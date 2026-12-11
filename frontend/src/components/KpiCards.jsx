const number = new Intl.NumberFormat("en-IE");

export default function KpiCards({ districts, neighbourhoods, year }) {
  const totalTransactions = districts.reduce(
    (sum, item) => sum + (item.knownTransactions || 0),
    0,
  );
  const suppressedCells = districts.reduce(
    (sum, item) => sum + (item.suppressedCells || 0),
    0,
  );
  const weightedSurface = districts.reduce(
    (acc, item) => {
      if (item.avgSurfaceM2PerTransaction && item.knownTransactions) {
        acc.surface += item.avgSurfaceM2PerTransaction * item.knownTransactions;
        acc.transactions += item.knownTransactions;
      }
      return acc;
    },
    { surface: 0, transactions: 0 },
  );
  const avgSurface = weightedSurface.transactions
    ? weightedSurface.surface / weightedSurface.transactions
    : null;

  const cards = [
    [`Known residential transactions (${year})`, number.format(totalTransactions)],
    ["Districts / neighbourhoods", `${districts.length} / ${neighbourhoods.length}`],
    ["Avg surface per transaction", avgSurface ? `${avgSurface.toFixed(1)} m²` : "—"],
    ["Suppressed small cells excluded", number.format(suppressedCells)],
  ];

  return (
    <section className="kpi-grid" aria-label="Key performance indicators">
      {cards.map(([label, value]) => (
        <article className="card" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </article>
      ))}
    </section>
  );
}
