# Source and licence

Data in `bi/data/` is derived from official open data published by the
**Ajuntament de Barcelona (Open Data BCN)** under
[Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

Datasets:

- `notaris_compravendes_trans_tip_us` — number of real-estate property
  transactions based on notarial records, by property use.
- `notaris_compravendes_trans_tip_us_sup` — surface (m²) of properties
  transmitted by sale transaction, same grain.

Retrieved 2026-12-11 via the CKAN API (`package_show` + paginated
`datastore_search`) by the pipeline in `data-pipeline/`. Years: 2024–2025.

Caveats that must stay attached to every chart, screenshot and export:

- Only **geolocated** transactions are published.
- Small cells published as `..` are **suppressed**: they are stored as
  null with a suppression flag, never as zero. Known totals are therefore
  **lower bounds**.
- This dataset contains **no price data**. It measures transaction volume
  and transmitted surface only.
- Average surface is a mean over paired known cells and is
  composition-sensitive; it is not a typical dwelling size.

Attribution line for dashboards and screenshots:

> Source: Ajuntament de Barcelona, Open Data BCN (CC BY 4.0). Known-cell
> totals are lower bounds; suppressed small counts excluded.
