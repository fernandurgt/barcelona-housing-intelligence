export default function DistrictChart({ districts }) {
  const rows = [...districts]
    .filter((item) => item.knownTransactions)
    .sort((a, b) => b.knownTransactions - a.knownTransactions);

  if (!rows.length) return null;
  const max = Math.max(...rows.map((row) => row.knownTransactions));

  return (
    <section className="panel">
      <h2>Known residential transactions by district</h2>
      <div className="bars">
        {rows.map((row) => (
          <div className="bar-row" key={row.districtCode}>
            <span>{row.districtName}</span>
            <svg
              viewBox="0 0 100 8"
              role="img"
              aria-label={`${row.districtName}: ${row.knownTransactions} known residential transactions`}
            >
              <rect width={(row.knownTransactions / max) * 100} height="8" rx="4" />
            </svg>
            <strong>{row.knownTransactions.toLocaleString("en-IE")}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
