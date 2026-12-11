"""KPI computation for cleaned housing records."""

from __future__ import annotations

from collections import defaultdict
from statistics import median


def compute_kpis(records: list[dict]) -> dict:
    if not records:
        return {"listing_count": 0, "median_price_eur": None, "median_price_per_m2": None, "by_district": {}}

    by_district: dict[str, list[dict]] = defaultdict(list)
    for record in records:
        by_district[record["district"]].append(record)

    district_kpis = {}
    for district, items in sorted(by_district.items()):
        rooms = [item["rooms"] for item in items if item.get("rooms") is not None]
        district_kpis[district] = {
            "listing_count": len(items),
            "median_price_eur": round(median(item["price_eur"] for item in items), 2),
            "median_price_per_m2": round(median(item["price_per_m2"] for item in items), 2),
            "mean_rooms": round(sum(rooms) / len(rooms), 2) if rooms else None,
        }

    return {
        "listing_count": len(records),
        "median_price_eur": round(median(item["price_eur"] for item in records), 2),
        "median_price_per_m2": round(median(item["price_per_m2"] for item in records), 2),
        "by_district": district_kpis,
    }
