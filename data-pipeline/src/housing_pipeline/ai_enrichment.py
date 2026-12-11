"""Provider-agnostic AI enrichment with a deterministic local fallback.

No external API key is required. A hosted LLM provider can implement the same
``EnrichmentProvider`` protocol later; its data policy, cost and evaluation must
be documented before use.
"""

from __future__ import annotations

from typing import Protocol


class EnrichmentProvider(Protocol):
    def enrich(self, record: dict) -> dict:
        """Return a copy of record with ai_summary, ai_segment and ai_tags."""
        ...


class LocalFallbackEnricher:
    """Deterministic summarizer/classifier used for development and tests."""

    def enrich(self, record: dict) -> dict:
        price_per_m2 = record["price_per_m2"]
        if price_per_m2 < 3500:
            segment = "budget"
        elif price_per_m2 < 6000:
            segment = "mid-market"
        else:
            segment = "premium"

        tags = [segment, record["district"].lower().replace(" ", "-")]
        if record.get("rooms") is not None and record["rooms"] >= 3:
            tags.append("family-size")
        if record["surface_m2"] < 50:
            tags.append("compact")

        summary = (
            f"{record['property_type'].title()} in {record['district']} "
            f"({record['surface_m2']:.0f} m², €{record['price_eur']:,.0f}, "
            f"€{price_per_m2:,.0f}/m²), classified as {segment}."
        )
        return {**record, "ai_summary": summary, "ai_segment": segment, "ai_tags": tags}


def enrich_records(records: list[dict], provider: EnrichmentProvider | None = None) -> list[dict]:
    active_provider = provider or LocalFallbackEnricher()
    return [active_provider.enrich(record) for record in records]
