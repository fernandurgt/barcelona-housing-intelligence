"""Data-quality reporting."""

from __future__ import annotations

from collections import Counter

from .clean import REQUIRED_FIELDS


def quality_report(input_rows: list[dict], accepted: list[dict], rejected: list[dict]) -> dict:
    total = len(input_rows)
    required_values = total * len(REQUIRED_FIELDS)
    present_values = sum(
        1
        for row in input_rows
        for field in REQUIRED_FIELDS
        if str(row.get(field, "")).strip() != ""
    )
    reasons = Counter(row.get("_rejection_reason", "unknown") for row in rejected)
    duplicates = reasons.get("duplicate external_id", 0)

    return {
        "input_rows": total,
        "accepted_rows": len(accepted),
        "rejected_rows": len(rejected),
        "rejection_rate": round(len(rejected) / total, 4) if total else 0.0,
        "duplicate_rows": duplicates,
        "duplicate_rate": round(duplicates / total, 4) if total else 0.0,
        "completeness": round(present_values / required_values, 4) if required_values else 0.0,
        "rejection_reasons": dict(sorted(reasons.items())),
        "checks": {
            "has_accepted_rows": len(accepted) > 0,
            "all_accepted_prices_positive": all(row["price_eur"] > 0 for row in accepted),
            "all_accepted_surfaces_positive": all(row["surface_m2"] > 0 for row in accepted),
            "unique_external_ids": len({row["external_id"] for row in accepted}) == len(accepted),
        },
    }
