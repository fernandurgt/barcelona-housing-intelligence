function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const eur = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export default function KpiCards({ properties }) {
  const medianPrice = median(properties.map((item) => Number(item.priceEur)));
  const medianPerM2 = median(properties.map((item) => Number(item.pricePerM2)));
  const districts = new Set(properties.map((item) => item.district)).size;

  const cards = [
    ["Listings in view", properties.length],
    ["Median price", medianPrice ? eur.format(medianPrice) : "—"],
    ["Median price/m²", medianPerM2 ? eur.format(medianPerM2) : "—"],
    ["Districts", districts],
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
