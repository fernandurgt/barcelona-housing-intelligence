"""Command-line entry point for the housing data pipeline."""

from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

from .ai_enrichment import enrich_records
from .clean import clean_records
from .kpis import compute_kpis
from .quality import quality_report


def run(input_path: Path, out_dir: Path) -> dict:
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

    (out_dir / "enriched_properties.json").write_text(
        json.dumps(enriched, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (out_dir / "kpis.json").write_text(
        json.dumps(kpis, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (out_dir / "quality_report.json").write_text(
        json.dumps(quality, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    return {"kpis": kpis, "quality": quality}


def main() -> None:
    parser = argparse.ArgumentParser(description="Barcelona housing data pipeline")
    parser.add_argument("--input", required=True, type=Path, help="Input CSV path")
    parser.add_argument("--out-dir", required=True, type=Path, help="Output directory")
    args = parser.parse_args()
    result = run(args.input, args.out_dir)
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
