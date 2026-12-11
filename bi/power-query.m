// ============================================================
// Barcelona Housing Intelligence — Power Query (M) scripts
// In Power BI Desktop: Transform data > New Source > Blank Query,
// paste one query at a time, rename it to the table name shown.
// Change FolderPath once per machine (parameter recommended:
// Home > Manage Parameters > FolderPath, type Text).
// ============================================================

// ---------- fact_market_monthly ----------
let
    FolderPath = "C:\path\to\barcelona-housing-intelligence\bi\data",
    Source = Csv.Document(
        File.Contents(FolderPath & "\fact_market_monthly.csv"),
        [Delimiter = ",", Encoding = 65001, QuoteStyle = QuoteStyle.None]
    ),
    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),
    Typed = Table.TransformColumnTypes(Headers, {
        {"date_key", type date},
        {"year", Int64.Type}, {"month", Int64.Type},
        {"district_code", Int64.Type}, {"district_name", type text},
        {"neighbourhood_code", Int64.Type}, {"neighbourhood_name", type text},
        {"use_type_code", Int64.Type}, {"use_type", type text},
        {"transactions", Int64.Type},
        {"transactions_suppressed", type logical},
        {"surface_m2", type number},
        {"surface_suppressed", type logical},
        {"paired_transactions", Int64.Type},
        {"paired_surface_m2", type number}
    })
in
    Typed

// ---------- dim_district ----------
// let
//     FolderPath = "C:\path\to\barcelona-housing-intelligence\bi\data",
//     Source = Csv.Document(File.Contents(FolderPath & "\dim_district.csv"),
//         [Delimiter = ",", Encoding = 65001, QuoteStyle = QuoteStyle.None]),
//     Headers = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),
//     Typed = Table.TransformColumnTypes(Headers, {
//         {"district_code", Int64.Type}, {"district_name", type text}})
// in Typed

// ---------- dim_neighbourhood ----------
// Same pattern, file dim_neighbourhood.csv, types:
// district_code/neighbourhood_code Int64, names text.

// ---------- dim_use_type ----------
// Same pattern, file dim_use_type.csv, types:
// use_type_code Int64, use_type text.

// ---------- dim_date ----------
// Same pattern, file dim_date.csv, types:
// date type date, year/month Int64, year_month text.

// ============================================================
// Variant: connect directly to PostgreSQL views instead of CSVs
// (after running the pipeline with --load-postgres and starting
// docker compose). Get Data > PostgreSQL database, or paste:
// ============================================================
// let
//     Source = PostgreSQL.Database("localhost", "housing"),
//     DistrictYearly = Source{[Schema = "public", Item = "market_district_yearly"]}[Data],
//     NeighbourhoodRanked = Source{[Schema = "public", Item = "market_neighbourhood_yearly_ranked"]}[Data]
// in
//     DistrictYearly
// Note: import mode recommended for the portfolio dashboard;
// DirectQuery only if you demo the live stack locally.
