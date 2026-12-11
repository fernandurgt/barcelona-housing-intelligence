export default function MarketTable({ neighbourhoods }) {
  if (!neighbourhoods.length) {
    return <p className="state">No neighbourhoods found for this filter.</p>;
  }

  return (
    <section className="panel">
      <h2>Neighbourhood ranking</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Neighbourhood</th>
              <th>District</th>
              <th>Known transactions</th>
              <th>Avg surface</th>
              <th>Share of city</th>
            </tr>
          </thead>
          <tbody>
            {neighbourhoods.map((item) => (
              <tr key={item.neighbourhoodCode}>
                <td>{item.rank}</td>
                <td>{item.neighbourhoodName}</td>
                <td>{item.districtName}</td>
                <td>{item.knownTransactions?.toLocaleString("en-IE") ?? "—"}</td>
                <td>
                  {item.avgSurfaceM2PerTransaction
                    ? `${Number(item.avgSurfaceM2PerTransaction).toFixed(1)} m²`
                    : "—"}
                </td>
                <td>
                  {item.shareOfCityPct != null
                    ? `${Number(item.shareOfCityPct).toFixed(2)}%`
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
