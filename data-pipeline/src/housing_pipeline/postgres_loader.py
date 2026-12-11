"""Idempotent PostgreSQL loader for official market records.

Requires the optional ``psycopg`` dependency and the Flyway V2 schema.
Connection comes from ``DATABASE_URL``; no credentials live in code.

Each load runs in one transaction: an ``ingestion_runs`` row is created,
records are upserted on the monthly grain, and the run is marked
SUCCEEDED with row counts. Re-running the same load updates in place.
"""

from __future__ import annotations

import json
import os
import uuid
from typing import Callable

UPSERT_SQL = """
INSERT INTO market_transactions_monthly (
    year, month, district_code, district_name,
    neighbourhood_code, neighbourhood_name,
    use_type_code, use_type,
    transactions, transactions_suppressed,
    surface_m2, surface_suppressed,
    source_dataset, ingestion_run_id, updated_at
) VALUES (
    %(year)s, %(month)s, %(district_code)s, %(district_name)s,
    %(neighbourhood_code)s, %(neighbourhood_name)s,
    %(use_type_code)s, %(use_type)s,
    %(transactions)s, %(transactions_suppressed)s,
    %(surface_m2)s, %(surface_suppressed)s,
    %(source_dataset)s, %(ingestion_run_id)s, now()
)
ON CONFLICT (year, month, district_code, neighbourhood_code, use_type_code)
DO UPDATE SET
    district_name = EXCLUDED.district_name,
    neighbourhood_name = EXCLUDED.neighbourhood_name,
    use_type = EXCLUDED.use_type,
    transactions = EXCLUDED.transactions,
    transactions_suppressed = EXCLUDED.transactions_suppressed,
    surface_m2 = EXCLUDED.surface_m2,
    surface_suppressed = EXCLUDED.surface_suppressed,
    source_dataset = EXCLUDED.source_dataset,
    ingestion_run_id = EXCLUDED.ingestion_run_id,
    updated_at = now()
"""

INSERT_RUN_SQL = """
INSERT INTO ingestion_runs (
    id, source, source_dataset, licence, retrieved_at,
    input_rows, accepted_rows, rejected_rows, status, metadata
) VALUES (
    %(id)s, %(source)s, %(source_dataset)s, %(licence)s, %(retrieved_at)s,
    %(input_rows)s, 0, %(rejected_rows)s, 'RUNNING', %(metadata)s::jsonb
)
"""

FINISH_RUN_SQL = """
UPDATE ingestion_runs
SET status = 'SUCCEEDED', finished_at = now(), accepted_rows = %(accepted_rows)s
WHERE id = %(id)s
"""


def _connect(database_url: str):
    try:
        import psycopg
    except ImportError as exc:  # pragma: no cover - exercised only without extra
        raise RuntimeError(
            "psycopg is required for --load-postgres; install the optional "
            "dependency: pip install 'housing-pipeline[postgres]'"
        ) from exc
    return psycopg.connect(database_url)


def load_market_records(
    records: list[dict],
    manifest: dict,
    quality: dict,
    database_url: str | None = None,
    connect: Callable[[str], object] | None = None,
) -> dict:
    """Upsert records and record the ingestion run. Returns run summary."""
    url = database_url or os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL environment variable is not set")

    run_id = str(uuid.uuid4())
    rejected = (
        quality.get("invalid_transaction_rows", 0)
        + quality.get("invalid_surface_rows", 0)
        + quality.get("duplicate_grain_rows", 0)
    )
    input_rows = quality.get("transaction_rows_in", 0) + quality.get("surface_rows_in", 0)
    source_dataset = "+".join(manifest.get("datasets", []))

    rows = [
        {
            **record,
            "source_dataset": source_dataset,
            "ingestion_run_id": run_id,
        }
        for record in records
    ]

    connection_factory = connect or _connect
    with connection_factory(url) as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                INSERT_RUN_SQL,
                {
                    "id": run_id,
                    "source": manifest.get("source", "unknown"),
                    "source_dataset": source_dataset,
                    "licence": manifest.get("licence"),
                    "retrieved_at": manifest.get("retrieved_at"),
                    "input_rows": input_rows,
                    "rejected_rows": rejected,
                    "metadata": json.dumps(
                        {"resources": manifest.get("resources", []), "quality": quality}
                    ),
                },
            )
            cursor.executemany(UPSERT_SQL, rows)
            cursor.execute(
                FINISH_RUN_SQL, {"id": run_id, "accepted_rows": len(rows)}
            )
        connection.commit()

    return {
        "ingestion_run_id": run_id,
        "input_rows": input_rows,
        "upserted_rows": len(rows),
        "rejected_rows": rejected,
    }
