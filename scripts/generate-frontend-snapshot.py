#!/usr/bin/env python3
"""Generate the frontend official-data snapshot from pipeline outputs.

Usage:
    cd data-pipeline
    PYTHONPATH=src python3 -m housing_pipeline.cli open-data \
        --from-year 2024 --to-year 2025 --out-dir out
    python3 ../scripts/generate-frontend-snapshot.py --pipeline-out out

Reads market_transactions_monthly.csv + ingestion_manifest.json +
market_quality_report.json and writes an aggregated, residential-only
district/neighbourhood summary JSON for the static dashboard. The source
is Open Data BCN (Ajuntament de Barcelona), CC BY 4.0. Totals are
known-cell lower bounds (suppressed small counts excluded); the dataset
contains no prices.
"""

import argparse
import csv
import json
from collections import defaultdict
from pathlib import Path

RESIDENTIAL_USE_TYPE_CODE = 1


def aggregate(rows, key_fields):
    buckets = defaultdict(
        lambda: {
            "knownTransactions": 0,
            "suppressedCells": 0,
            "pairedTransactions": 0,
            "pairedSurfaceM2": 0.0,
        }
    )
    for row in rows:
        if int(row["use_type_code"]) != RESIDENTIAL_USE_TYPE_CODE:
            continue
        key = tuple(row[field] for field in key_fields)
        bucket = buckets[key]
        transactions = row["transactions"].strip()
        surface = row["surface_m2"].strip()
        if transactions:
            bucket["knownTransactions"] += int(float(transactions))
        if row["transactions_suppressed"] == "True":
            bucket["suppressedCells"] += 1
        if transactions and surface and int(float(transactions)) > 0:
            bucket["pairedTransactions"] += int(float(transactions))
            bucket["pairedSurfaceM2"] += float(surface)

    result = []
    for key, bucket in buckets.items():
        avg = (
            round(bucket["pairedSurfaceM2"] / bucket["pairedTransactions"], 2)
            if bucket["pairedTransactions"]
            else None
        )
        entry = dict(zip(key_fields, key))
        entry.update(
            knownTransactions=bucket["knownTransactions"],
            suppressedCells=bucket["suppressedCells"],
            avgSurfaceM2PerTransaction=avg,
        )
        result.append(entry)
    result.sort(key=lambda item: item["knownTransactions"], reverse=True)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pipeline-out", required=True, help="Pipeline output directory")
    parser.add_argument(
        "--output",
        default="frontend/src/data/marketSnapshot.json",
        help="Snapshot JSON path (relative to repo root)",
    )
    args = parser.parse_args()

    out_dir = Path(args.pipeline_out)
    rows = list(
        csv.DictReader((out_dir / "market_transactions_monthly.csv").open(encoding="utf-8"))
    )
    manifest = json.loads((out_dir / "ingestion_manifest.json").read_text(encoding="utf-8"))
    quality = json.loads(
        (out_dir / "market_quality_report.json").read_text(encoding="utf-8")
    )

    years = sorted({int(row["year"]) for row in rows})
    districts_by_year = {}
    neighbourhoods_by_year = {}
    for year in years:
        year_rows = [row for row in rows if int(row["year"]) == year]
        districts = aggregate(year_rows, ["district_code", "district_name"])
        districts_by_year[str(year)] = [
            {
                "districtCode": int(item["district_code"]),
                "districtName": item["district_name"],
                "knownTransactions": item["knownTransactions"],
                "suppressedCells": item["suppressedCells"],
                "avgSurfaceM2PerTransaction": item["avgSurfaceM2PerTransaction"],
            }
            for item in districts
        ]
        neighbourhoods = aggregate(
            year_rows,
            ["district_code", "district_name", "neighbourhood_code", "neighbourhood_name"],
        )
        city_total = sum(item["knownTransactions"] for item in neighbourhoods) or 1
        neighbourhoods_by_year[str(year)] = [
            {
                "rank": rank,
                "districtCode": int(item["district_code"]),
                "districtName": item["district_name"],
                "neighbourhoodCode": int(item["neighbourhood_code"]),
                "neighbourhoodName": item["neighbourhood_name"],
                "knownTransactions": item["knownTransactions"],
                "suppressedCells": item["suppressedCells"],
                "avgSurfaceM2PerTransaction": item["avgSurfaceM2PerTransaction"],
                "shareOfCityPct": round(item["knownTransactions"] / city_total * 100, 2),
            }
            for rank, item in enumerate(neighbourhoods, start=1)
        ]

    snapshot = {
        "source": "Ajuntament de Barcelona, Open Data BCN",
        "licence": "CC BY 4.0",
        "licenceUrl": "https://creativecommons.org/licenses/by/4.0/",
        "datasets": manifest["datasets"],
        "retrievedAt": manifest["retrieved_at"],
        "retrievalMethod": manifest["retrieval_method"],
        "grain": "Residential notarial transactions by year, district and neighbourhood",
        "caveat": (
            "Known-cell totals are lower bounds: suppressed small counts are "
            "excluded and only geolocated transactions are published. "
            "This dataset contains no price data."
        ),
        "quality": {
            "joinedRecords": quality["joined_records"],
            "districtsCovered": quality["districts_covered"],
            "neighbourhoodsCovered": quality["neighbourhoods_covered"],
            "suppressedTransactionCells": quality["suppressed_transaction_cells"],
        },
        "years": years,
        "districtsByYear": districts_by_year,
        "neighbourhoodsByYear": neighbourhoods_by_year,
    }

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Wrote {output} ({output.stat().st_size} bytes), years={years}")


if __name__ == "__main__":
    main()
