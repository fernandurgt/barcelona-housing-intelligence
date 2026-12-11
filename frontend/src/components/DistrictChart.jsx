export default function DistrictChart({ properties }) {
  const grouped = properties.reduce((acc, item) => {
    acc[item.district] = acc[item.district] || [];
    acc[item.district].push(Number(item.pricePerM2));
    return acc;
  }, {});

  const rows = Object.entries(grouped)
    .map(([district, values]) => ({
      district,
      average: values.reduce((sum, value) => sum + value, 0) / values.length,
    }))
    .sort((a, b) => b.average - a.average);

  if (!rows.length) return null;
  const max = Math.max(...rows.map((row) => row.average));

  return (
    <section className="panel">
      <h2>Average price/m² by district</h2>
      <div className="bars">
        {rows.map((row) => (
          <div className="bar-row" key={row.district}>
            <span>{row.district}</span>
            <svg viewBox="0 0 100 8" role="img" aria-label={`${row.district} average price per square metre`}>
              <rect width={(row.average / max) * 100} height="8" rx="4" />
            </svg>
            <strong>€{Math.round(row.average).toLocaleString("en-IE")}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
