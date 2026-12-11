package com.fernandosilva.housing.market;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/**
 * Read access to the analytical market views built on official
 * Open Data BCN notarial transactions. Totals are known-cell lower
 * bounds: suppressed small counts are NULL in the source data.
 */
@Repository
public class MarketRepository {

    private static final RowMapper<DistrictMarketResponse> DISTRICT_MAPPER = (rs, rowNum) ->
            new DistrictMarketResponse(
                    rs.getInt("year"),
                    rs.getInt("district_code"),
                    rs.getString("district_name"),
                    rs.getInt("use_type_code"),
                    rs.getString("use_type"),
                    rs.getObject("known_transactions", Long.class),
                    rs.getLong("suppressed_cells"),
                    rs.getBigDecimal("avg_surface_m2_per_transaction"));

    private static final RowMapper<NeighbourhoodMarketResponse> NEIGHBOURHOOD_MAPPER =
            (rs, rowNum) -> new NeighbourhoodMarketResponse(
                    rs.getInt("year"),
                    rs.getInt("district_code"),
                    rs.getString("district_name"),
                    rs.getInt("neighbourhood_code"),
                    rs.getString("neighbourhood_name"),
                    rs.getInt("use_type_code"),
                    rs.getString("use_type"),
                    rs.getObject("known_transactions", Long.class),
                    rs.getLong("suppressed_cells"),
                    rs.getBigDecimal("avg_surface_m2_per_transaction"),
                    rs.getLong("city_rank"),
                    rs.getBigDecimal("share_of_city_pct"));

    private final JdbcTemplate jdbcTemplate;

    public MarketRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<DistrictMarketResponse> districtYearly(int year, int useTypeCode) {
        return jdbcTemplate.query(
                """
                SELECT year, district_code, district_name, use_type_code, use_type,
                       known_transactions, suppressed_cells,
                       avg_surface_m2_per_transaction
                FROM market_district_yearly
                WHERE year = ? AND use_type_code = ?
                ORDER BY known_transactions DESC NULLS LAST, district_name
                """,
                DISTRICT_MAPPER,
                year,
                useTypeCode);
    }

    public List<NeighbourhoodMarketResponse> neighbourhoodYearly(
            int year, int useTypeCode, Integer districtCode, int limit) {
        return jdbcTemplate.query(
                """
                SELECT year, district_code, district_name,
                       neighbourhood_code, neighbourhood_name,
                       use_type_code, use_type, known_transactions,
                       suppressed_cells, avg_surface_m2_per_transaction,
                       city_rank, share_of_city_pct
                FROM market_neighbourhood_yearly_ranked
                WHERE year = ? AND use_type_code = ?
                  AND (?::integer IS NULL OR district_code = ?::integer)
                ORDER BY city_rank, neighbourhood_name
                LIMIT ?
                """,
                NEIGHBOURHOOD_MAPPER,
                year,
                useTypeCode,
                districtCode,
                districtCode,
                limit);
    }
}
