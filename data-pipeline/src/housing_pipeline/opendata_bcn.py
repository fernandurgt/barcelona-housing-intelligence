"""Official Open Data BCN ingestion: notarial property transactions.

Source: Ajuntament de Barcelona, Open Data BCN (CC BY 4.0).
Two CKAN datasets share the same grain (year, month, district,
neighbourhood, property use type):

- ``notaris_compravendes_trans_tip_us``     -> transaction count (``Nombre``)
- ``notaris_compravendes_trans_tip_us_sup`` -> transmitted surface (``Superficie_m2``)

Only geolocated transactions are included by the publisher, and small
counts are suppressed as ``".."``. Suppressed values become ``None`` with an
explicit flag; they are never treated as zero. This dataset contains no
prices.

Standard library only. The HTTP opener is injectable so tests never touch
the network.
"""

from __future__ import annotations

import json
import re
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from typing import Callable

CKAN_BASE_URL = "https://opendata-ajuntament.barcelona.cat/data/api/3/action/"
TRANSACTIONS_DATASET = "notaris_compravendes_trans_tip_us"
SURFACE_DATASET = "notaris_compravendes_trans_tip_us_sup"
SOURCE_NAME = "Open Data BCN (Ajuntament de Barcelona)"
LICENCE = "CC BY 4.0"
RESIDENTIAL_USE_TYPE_CODE = 1
SUPPRESSED = ".."
PAGE_SIZE = 1000

# opener(url) -> parsed JSON dict
Opener = Callable[[str], dict]


def _default_opener(url: str) -> dict:
    request = urllib.request.Request(
        url, headers={"User-Agent": "barcelona-housing-intelligence/0.2"}
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


class OpenDataBcnClient:
    """Minimal CKAN client: package_show discovery + datastore_search paging."""

    def __init__(self, opener: Opener | None = None, base_url: str = CKAN_BASE_URL):
        self._opener = opener or _default_opener
        self._base_url = base_url

    def _get(self, action: str, params: dict) -> dict:
        url = self._base_url + action + "?" + urllib.parse.urlencode(params)
        payload = self._opener(url)
        if not payload.get("success"):
            raise RuntimeError(f"CKAN {action} failed: {payload.get('error')}")
        return payload["result"]

    def discover_resources(self, dataset_id: str) -> dict[int, dict]:
        """Return {year: resource} for datastore-active yearly resources."""
        package = self._get("package_show", {"id": dataset_id})
        resources: dict[int, dict] = {}
        for resource in package.get("resources", []):
            if not resource.get("datastore_active"):
                continue
            match = re.match(r"(\d{4})_", resource.get("name", ""))
            if match:
                resources[int(match.group(1))] = resource
        return resources

    def fetch_resource_records(self, resource_id: str) -> list[dict]:
        records: list[dict] = []
        offset = 0
        while True:
            result = self._get(
                "datastore_search",
                {"resource_id": resource_id, "limit": PAGE_SIZE, "offset": offset},
            )
            batch = result.get("records", [])
            records.extend(batch)
            offset += len(batch)
            if not batch or offset >= int(result.get("total", 0)):
                return records

    def fetch_years(self, from_year: int, to_year: int) -> dict:
        """Fetch both datasets for a year range. Returns raw rows + manifest."""
        manifest_resources = []
        raw: dict[str, list[dict]] = {"transactions": [], "surface": []}
        for key, dataset_id in (
            ("transactions", TRANSACTIONS_DATASET),
            ("surface", SURFACE_DATASET),
        ):
            resources = self.discover_resources(dataset_id)
            for year in range(from_year, to_year + 1):
                resource = resources.get(year)
                if resource is None:
                    raise RuntimeError(
                        f"No datastore-active resource for {dataset_id} year {year}; "
                        f"available years: {sorted(resources)}"
                    )
                rows = self.fetch_resource_records(resource["id"])
                raw[key].extend(rows)
                manifest_resources.append(
                    {
                        "dataset": dataset_id,
                        "year": year,
                        "resource_id": resource["id"],
                        "resource_name": resource.get("name"),
                        "rows": len(rows),
                    }
                )
        manifest = {
            "source": SOURCE_NAME,
            "licence": LICENCE,
            "datasets": [TRANSACTIONS_DATASET, SURFACE_DATASET],
            "retrieved_at": datetime.now(timezone.utc).isoformat(),
            "retrieval_method": "CKAN package_show + datastore_search (paginated)",
            "resources": manifest_resources,
        }
        return {"transactions": raw["transactions"], "surface": raw["surface"], "manifest": manifest}


def parse_measure(value) -> tuple[float | None, bool]:
    """Parse a measure cell. Returns (value, suppressed).

    ``".."`` is the publisher's suppression marker for small counts.
    Catalan number formats (``1.234,5``) are handled defensively.
    """
    if value is None:
        return None, False
    text = str(value).strip()
    if text == SUPPRESSED:
        return None, True
    if text == "":
        return None, False
    if re.fullmatch(r"-?\d{1,3}(\.\d{3})+(,\d+)?", text):
        text = text.replace(".", "").replace(",", ".")
    elif "," in text and "." not in text:
        text = text.replace(",", ".")
    try:
        return float(text), False
    except ValueError:
        return None, False


def _grain_key(row: dict) -> tuple[int, int, int, int, int] | None:
    try:
        year = int(float(row["Any"]))
        month = int(float(row["Mes"]))
        district_code = int(float(row["Codi_Districte"]))
        neighbourhood_code = int(float(row["Codi_Barri"]))
        use_type_code = int(float(row["Tipologia_Us_Codi"]))
    except (KeyError, TypeError, ValueError):
        return None
    if not (2012 <= year <= 2100 and 1 <= month <= 12):
        return None
    if district_code <= 0 or neighbourhood_code <= 0 or use_type_code <= 0:
        return None
    return year, month, district_code, neighbourhood_code, use_type_code


def transform_market_records(
    transaction_rows: list[dict], surface_rows: list[dict]
) -> tuple[list[dict], dict]:
    """Join transactions + surface on the shared grain (outer join).

    Returns (records, quality). Invalid-grain rows are dropped and counted;
    suppressed measures stay null with flags.
    """
    quality = {
        "transaction_rows_in": len(transaction_rows),
        "surface_rows_in": len(surface_rows),
        "invalid_transaction_rows": 0,
        "invalid_surface_rows": 0,
        "duplicate_grain_rows": 0,
        "unmatched_transaction_rows": 0,
        "unmatched_surface_rows": 0,
        "suppressed_transaction_cells": 0,
        "suppressed_surface_cells": 0,
    }

    def index(rows: list[dict], invalid_key: str) -> dict[tuple, dict]:
        indexed: dict[tuple, dict] = {}
        for row in rows:
            key = _grain_key(row)
            if key is None:
                quality[invalid_key] += 1
                continue
            if key in indexed:
                quality["duplicate_grain_rows"] += 1
                continue
            indexed[key] = row
        return indexed

    transactions = index(transaction_rows, "invalid_transaction_rows")
    surface = index(surface_rows, "invalid_surface_rows")

    records: list[dict] = []
    for key in sorted(set(transactions) | set(surface)):
        year, month, district_code, neighbourhood_code, use_type_code = key
        tx_row = transactions.get(key)
        sup_row = surface.get(key)
        if tx_row is None:
            quality["unmatched_surface_rows"] += 1
        if sup_row is None:
            quality["unmatched_transaction_rows"] += 1
        base = tx_row or sup_row

        tx_value, tx_suppressed = parse_measure(tx_row.get("Nombre")) if tx_row else (None, False)
        sup_value, sup_suppressed = (
            parse_measure(sup_row.get("Superficie_m2")) if sup_row else (None, False)
        )
        quality["suppressed_transaction_cells"] += int(tx_suppressed)
        quality["suppressed_surface_cells"] += int(sup_suppressed)

        tx_count = int(tx_value) if tx_value is not None else None
        avg_surface = (
            round(sup_value / tx_count, 2)
            if sup_value is not None and tx_count
            else None
        )
        records.append(
            {
                "year": year,
                "month": month,
                "district_code": district_code,
                "district_name": str(base.get("Nom_Districte", "")).strip(),
                "neighbourhood_code": neighbourhood_code,
                "neighbourhood_name": str(base.get("Nom_Barri", "")).strip(),
                "use_type_code": use_type_code,
                "use_type": str(base.get("Tipologia_Us_Desc", "")).strip(),
                "transactions": tx_count,
                "transactions_suppressed": tx_suppressed,
                "surface_m2": round(sup_value, 2) if sup_value is not None else None,
                "surface_suppressed": sup_suppressed,
                "avg_surface_m2_per_transaction": avg_surface,
            }
        )

    quality.update(
        {
            "joined_records": len(records),
            "years": sorted({r["year"] for r in records}),
            "months_covered": sorted({r["month"] for r in records}),
            "districts_covered": len({r["district_code"] for r in records}),
            "neighbourhoods_covered": len({r["neighbourhood_code"] for r in records}),
            "use_types": sorted({r["use_type"] for r in records if r["use_type"]}),
            "records_with_avg_surface": sum(
                1 for r in records if r["avg_surface_m2_per_transaction"] is not None
            ),
            "suppression_note": (
                "Suppressed cells ('..') are null, never zero; totals over known "
                "cells are lower bounds."
            ),
        }
    )
    return records, quality


def market_kpi_summary(records: list[dict]) -> dict:
    """Residential district summary per year from known (non-suppressed) cells.

    Average surface is paired: only cells where both transactions and
    surface are known contribute to numerator and denominator.
    """
    by_year_district: dict[tuple[int, str], dict] = defaultdict(
        lambda: {
            "known_transactions": 0,
            "suppressed_cells": 0,
            "paired_transactions": 0,
            "paired_surface_m2": 0.0,
        }
    )
    for record in records:
        if record["use_type_code"] != RESIDENTIAL_USE_TYPE_CODE:
            continue
        bucket = by_year_district[(record["year"], record["district_name"])]
        if record["transactions"] is not None:
            bucket["known_transactions"] += record["transactions"]
        if record["transactions_suppressed"]:
            bucket["suppressed_cells"] += 1
        if record["transactions"] and record["surface_m2"] is not None:
            bucket["paired_transactions"] += record["transactions"]
            bucket["paired_surface_m2"] += record["surface_m2"]

    summary: dict[str, list[dict]] = defaultdict(list)
    for (year, district), bucket in sorted(by_year_district.items()):
        avg = (
            round(bucket["paired_surface_m2"] / bucket["paired_transactions"], 2)
            if bucket["paired_transactions"]
            else None
        )
        summary[str(year)].append(
            {
                "district": district,
                "known_residential_transactions": bucket["known_transactions"],
                "suppressed_cells": bucket["suppressed_cells"],
                "avg_surface_m2_per_transaction": avg,
            }
        )
    for year in summary:
        summary[year].sort(
            key=lambda item: item["known_residential_transactions"], reverse=True
        )
    return {
        "grain": "year x district, residential use only",
        "caveat": (
            "Known-cell totals are lower bounds: suppressed small counts are "
            "excluded, and only geolocated transactions are published. "
            "This dataset has no price data."
        ),
        "by_year": dict(summary),
    }
