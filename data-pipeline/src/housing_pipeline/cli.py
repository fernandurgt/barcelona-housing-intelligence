"""Command-line entry point for the housing data pipeline.

Usage:
    # Synthetic sample (legacy form kept for CI compatibility)
    python -m housing_pipeline.cli --input data/sample_properties.csv --out-dir out
    python -m housing_pipeline.cli sample --input data/sample_properties.csv --out-dir out

    # Official Open Data BCN market data (CC BY 4.0)
    python -m housing_pipeline.cli open-data --from-year 2024 --to-year 2025 --out-dir out
    DATABASE_URL=postgresql://... python -m housing_pipeline.cli open-data --load-postgres --out-dir out
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from datetime import date
from pathlib import Path

from .ai_enrichment import enrich_records
from .clean import clean_records
from .kpis import compute_kpis
from .opendata_bcn import OpenDataBcnClient, market_kpi_summary, transform_market_records
from .quality import quality_report


def _write_json(path: Path, payload: dict | list) -> None:
    path.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )


def run(input_path: Path, out_dir: Path) -> dict:
    """Synthetic-sample pipeline (v0.1 behaviour, unchanged)."""
    with input_path.open(newline="", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))

    accepted, rejected = clean_records(rows)
    enriched = enrich_records(accepted)
    kpis = compute_kpis(accepted)
    quality = quality_report(rows, accepted, rejected)

    out_dir.mkdir(parents=True, exist_ok=True)
    if accepted:
        with (out_dir / "cleaned_properties.csv").open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=list(accepted[0].keys()))
            writer.writeheader()
            writer.writerows(accepted)

    _write_json(out_dir / "enriched_properties.json", enriched)
    _write_json(out_dir / "kpis.json", kpis)
    _write_json(out_dir / "quality_report.json", quality)
    return {"kpis": kpis, "quality": quality}


def run_open_data(
    from_year: int,
    to_year: int,
    out_dir: Path,
    load_postgres: bool = False,
    client: OpenDataBcnClient | None = None,
) -> dict:
    """Fetch official Open Data BCN transactions + surface, join, summarise."""
    client = client or OpenDataBcnClient()
    fetched = client.fetch_years(from_year, to_year)
    records, quality = transform_market_records(fetched["transactions"], fetched["surface"])
    kpis = market_kpi_summary(records)
    manifest = fetched["manifest"]

    out_dir.mkdir(parents=True, exist_ok=True)
    if records:
        with (out_dir / "market_transactions_monthly.csv").open(
            "w", newline="", encoding="utf-8"
        ) as handle:
            writer = csv.DictWriter(handle, fieldnames=list(records[0].keys()))
            writer.writeheader()
            writer.writerows(records)
    _write_json(out_dir / "market_kpis.json", kpis)
    _write_json(out_dir / "market_quality_report.json", quality)
    _write_json(out_dir / "ingestion_manifest.json", manifest)

    result = {"manifest": manifest, "quality": quality, "kpis": kpis}
    if load_postgres:
        from .postgres_loader import load_market_records

        result["load"] = load_market_records(records, manifest, quality)
    return result


def main(argv: list[str] | None = None) -> None:
    argv = list(sys.argv[1:] if argv is None else argv)
    # Legacy invocation without subcommand = synthetic sample pipeline.
    if not argv or argv[0] not in ("sample", "open-data"):
        argv = ["sample", *argv]

    parser = argparse.ArgumentParser(description="Barcelona housing data pipeline")
    subparsers = parser.add_subparsers(dest="command", required=True)

    sample = subparsers.add_parser("sample", help="Synthetic sample CSV pipeline")
    sample.add_argument("--input", required=True, type=Path, help="Input CSV path")
    sample.add_argument("--out-dir", required=True, type=Path, help="Output directory")

    latest_complete_year = date.today().year - 1
    open_data = subparsers.add_parser(
        "open-data", help="Official Open Data BCN notarial transactions + surface"
    )
    open_data.add_argument("--from-year", type=int, default=latest_complete_year)
    open_data.add_argument("--to-year", type=int, default=latest_complete_year)
    open_data.add_argument("--out-dir", required=True, type=Path, help="Output directory")
    open_data.add_argument(
        "--load-postgres",
        action="store_true",
        help="Upsert into PostgreSQL using DATABASE_URL (requires psycopg extra)",
    )

    args = parser.parse_args(argv)
    if args.command == "sample":
        result = run(args.input, args.out_dir)
    else:
        if args.from_year > args.to_year:
            parser.error("--from-year must be <= --to-year")
        result = run_open_data(
            args.from_year, args.to_year, args.out_dir, load_postgres=args.load_postgres
        )
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
