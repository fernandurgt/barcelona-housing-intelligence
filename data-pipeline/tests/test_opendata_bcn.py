import json
import sys
import unittest
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from housing_pipeline.opendata_bcn import (
    OpenDataBcnClient,
    market_kpi_summary,
    parse_measure,
    transform_market_records,
)
from housing_pipeline.postgres_loader import UPSERT_SQL, load_market_records


def tx_row(**overrides):
    row = {
        "Any": "2025", "Mes": "1", "Codi_Districte": "2", "Nom_Districte": "Eixample",
        "Codi_Barri": "7", "Nom_Barri": "la Dreta de l'Eixample",
        "Tipologia_Us_Codi": "1", "Tipologia_Us_Desc": "Residencial", "Nombre": "40",
    }
    row.update(overrides)
    return row


def sup_row(**overrides):
    row = {
        "Any": "2025", "Mes": "1", "Codi_Districte": "2", "Nom_Districte": "Eixample",
        "Codi_Barri": "7", "Nom_Barri": "la Dreta de l'Eixample",
        "Tipologia_Us_Codi": "1", "Tipologia_Us_Desc": "Residencial",
        "Superficie_m2": "3600",
    }
    row.update(overrides)
    return row


class ParseMeasureTest(unittest.TestCase):
    def test_suppression_is_null_never_zero(self):
        self.assertEqual(parse_measure(".."), (None, True))

    def test_catalan_number_format(self):
        self.assertEqual(parse_measure("1.234,5"), (1234.5, False))
        self.assertEqual(parse_measure("45"), (45.0, False))
        self.assertEqual(parse_measure(""), (None, False))


class TransformTest(unittest.TestCase):
    def test_join_computes_avg_surface(self):
        records, quality = transform_market_records([tx_row()], [sup_row()])
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["transactions"], 40)
        self.assertEqual(records[0]["avg_surface_m2_per_transaction"], 90.0)
        self.assertEqual(quality["joined_records"], 1)

    def test_suppressed_transactions_stay_null_with_flag(self):
        records, quality = transform_market_records(
            [tx_row(Nombre="..")], [sup_row()]
        )
        self.assertIsNone(records[0]["transactions"])
        self.assertTrue(records[0]["transactions_suppressed"])
        self.assertIsNone(records[0]["avg_surface_m2_per_transaction"])
        self.assertEqual(quality["suppressed_transaction_cells"], 1)

    def test_outer_join_and_invalid_rows_counted(self):
        records, quality = transform_market_records(
            [tx_row(), tx_row(Mes="13")],
            [sup_row(Codi_Barri="8", Nom_Barri="el Fort Pienc")],
        )
        self.assertEqual(len(records), 2)
        self.assertEqual(quality["invalid_transaction_rows"], 1)
        self.assertEqual(quality["unmatched_transaction_rows"], 1)
        self.assertEqual(quality["unmatched_surface_rows"], 1)

    def test_kpi_summary_excludes_suppressed_from_totals(self):
        records, _ = transform_market_records(
            [tx_row(), tx_row(Mes="2", Nombre="..")],
            [sup_row(), sup_row(Mes="2", Superficie_m2="900")],
        )
        summary = market_kpi_summary(records)
        eixample = summary["by_year"]["2025"][0]
        self.assertEqual(eixample["known_residential_transactions"], 40)
        self.assertEqual(eixample["suppressed_cells"], 1)
        self.assertEqual(eixample["avg_surface_m2_per_transaction"], 90.0)


class ClientTest(unittest.TestCase):
    def test_discovery_and_pagination_with_fixture_opener(self):
        pages = {
            0: [tx_row(), tx_row(Mes="2")],
            2: [tx_row(Mes="3")],
        }

        def opener(url):
            parsed = urllib.parse.urlparse(url)
            params = urllib.parse.parse_qs(parsed.query)
            if parsed.path.endswith("package_show"):
                return {"success": True, "result": {"resources": [
                    {"name": "2025_notaris_compravendes_trans_tip_us.csv",
                     "id": "res-2025", "datastore_active": True},
                    {"name": "2024_notaris_compravendes_trans_tip_us.csv",
                     "id": "res-2024", "datastore_active": False},
                ]}}
            offset = int(params["offset"][0])
            # Simulate a small page by honouring offset against fixture pages.
            batch = pages.get(offset, [])
            return {"success": True, "result": {"total": 3, "records": batch}}

        client = OpenDataBcnClient(opener=opener)
        resources = client.discover_resources("notaris_compravendes_trans_tip_us")
        self.assertEqual(sorted(resources), [2025])
        records = client.fetch_resource_records("res-2025")
        self.assertEqual(len(records), 3)


class FakeCursor:
    def __init__(self, log):
        self.log = log

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, sql, params=None):
        self.log.append(("execute", sql, params))

    def executemany(self, sql, rows):
        self.log.append(("executemany", sql, list(rows)))


class FakeConnection:
    def __init__(self, log):
        self.log = log
        self.committed = False

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def cursor(self):
        return FakeCursor(self.log)

    def commit(self):
        self.committed = True


class LoaderTest(unittest.TestCase):
    def test_upsert_is_idempotent_on_grain(self):
        self.assertIn(
            "ON CONFLICT (year, month, district_code, neighbourhood_code, use_type_code)",
            UPSERT_SQL,
        )

    def test_load_records_run_and_upserts_in_one_transaction(self):
        records, quality = transform_market_records([tx_row()], [sup_row()])
        manifest = {
            "source": "Open Data BCN (Ajuntament de Barcelona)",
            "licence": "CC BY 4.0",
            "datasets": ["a", "b"],
            "retrieved_at": "2026-12-11T00:00:00+00:00",
            "resources": [],
        }
        log = []
        connection = FakeConnection(log)
        summary = load_market_records(
            records, manifest, quality,
            database_url="postgresql://example.invalid/db",
            connect=lambda url: connection,
        )
        self.assertEqual(summary["upserted_rows"], 1)
        self.assertTrue(connection.committed)
        kinds = [entry[0] for entry in log]
        self.assertEqual(kinds, ["execute", "executemany", "execute"])
        run_params = log[0][2]
        self.assertEqual(run_params["licence"], "CC BY 4.0")
        self.assertEqual(json.loads(run_params["metadata"])["quality"]["joined_records"], 1)


if __name__ == "__main__":
    unittest.main()
