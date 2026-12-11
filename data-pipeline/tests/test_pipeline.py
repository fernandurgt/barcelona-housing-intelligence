import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from housing_pipeline.ai_enrichment import LocalFallbackEnricher, enrich_records
from housing_pipeline.clean import clean_records
from housing_pipeline.kpis import compute_kpis
from housing_pipeline.quality import quality_report


ROWS = [
    {
        "external_id": "a1",
        "title": "Flat A",
        "district": "Eixample",
        "neighbourhood": "",
        "price_eur": "450000",
        "surface_m2": "90",
        "rooms": "3",
        "bathrooms": "2",
        "property_type": "APARTMENT",
        "operation": "SALE",
        "source": "synthetic-sample",
        "listed_at": "2026-01-01",
    },
    {
        "external_id": "a1",
        "title": "Duplicate",
        "district": "Eixample",
        "neighbourhood": "",
        "price_eur": "450000",
        "surface_m2": "90",
        "rooms": "3",
        "bathrooms": "2",
        "property_type": "APARTMENT",
        "operation": "SALE",
        "source": "synthetic-sample",
        "listed_at": "2026-01-01",
    },
    {
        "external_id": "bad",
        "title": "Bad",
        "district": "",
        "neighbourhood": "",
        "price_eur": "100000",
        "surface_m2": "50",
        "rooms": "1",
        "bathrooms": "1",
        "property_type": "APARTMENT",
        "operation": "SALE",
        "source": "synthetic-sample",
        "listed_at": "2026-01-01",
    },
]


class PipelineTest(unittest.TestCase):
    def test_clean_dedupes_and_rejects_invalid(self):
        accepted, rejected = clean_records(ROWS)
        self.assertEqual(len(accepted), 1)
        self.assertEqual(len(rejected), 2)
        self.assertEqual(accepted[0]["price_per_m2"], 5000.0)

    def test_kpis_and_quality(self):
        accepted, rejected = clean_records(ROWS)
        kpis = compute_kpis(accepted)
        quality = quality_report(ROWS, accepted, rejected)
        self.assertEqual(kpis["listing_count"], 1)
        self.assertEqual(kpis["by_district"]["Eixample"]["median_price_per_m2"], 5000.0)
        self.assertEqual(quality["duplicate_rows"], 1)
        self.assertTrue(quality["checks"]["unique_external_ids"])

    def test_local_ai_fallback_is_deterministic(self):
        accepted, _ = clean_records(ROWS)
        enriched = enrich_records(accepted, LocalFallbackEnricher())
        self.assertEqual(enriched[0]["ai_segment"], "mid-market")
        self.assertIn("Eixample", enriched[0]["ai_summary"])


if __name__ == "__main__":
    unittest.main()
