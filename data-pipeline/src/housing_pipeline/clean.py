"""Cleaning, validation and deduplication for housing records."""

from __future__ import annotations

REQUIRED_FIELDS = ("external_id", "title", "district", "price_eur", "surface_m2")


def _to_float(value: str | None) -> float | None:
    if value is None or str(value).strip() == "":
        return None
    try:
        return float(str(value).replace(",", "."))
    except ValueError:
        return None


def clean_records(rows: list[dict[str, str]]) -> tuple[list[dict], list[dict]]:
    """Return (accepted, rejected). Rejected rows carry a `_rejection_reason`."""
    accepted: list[dict] = []
    rejected: list[dict] = []
    seen_ids: set[str] = set()

    for raw in rows:
        row = {key: (value.strip() if isinstance(value, str) else value) for key, value in raw.items()}
        external_id = row.get("external_id", "")

        if not external_id:
            rejected.append({**row, "_rejection_reason": "missing external_id"})
            continue
        if external_id in seen_ids:
            rejected.append({**row, "_rejection_reason": "duplicate external_id"})
            continue

        price = _to_float(row.get("price_eur"))
        surface = _to_float(row.get("surface_m2"))
        if not row.get("title") or not row.get("district"):
            rejected.append({**row, "_rejection_reason": "missing title or district"})
            continue
        if price is None or price <= 0:
            rejected.append({**row, "_rejection_reason": "invalid price_eur"})
            continue
        if surface is None or surface <= 0:
            rejected.append({**row, "_rejection_reason": "invalid surface_m2"})
            continue

        seen_ids.add(external_id)
        rooms = _to_float(row.get("rooms"))
        bathrooms = _to_float(row.get("bathrooms"))
        accepted.append(
            {
                "external_id": external_id,
                "title": row["title"],
                "district": row["district"],
                "neighbourhood": row.get("neighbourhood", ""),
                "price_eur": round(price, 2),
                "surface_m2": round(surface, 2),
                "price_per_m2": round(price / surface, 2),
                "rooms": int(rooms) if rooms is not None else None,
                "bathrooms": bathrooms,
                "property_type": row.get("property_type", "APARTMENT"),
                "operation": row.get("operation", "SALE"),
                "source": row.get("source", "unknown"),
                "listed_at": row.get("listed_at", ""),
            }
        )

    return accepted, rejected
