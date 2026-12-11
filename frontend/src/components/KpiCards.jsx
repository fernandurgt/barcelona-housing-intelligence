const fmt = new Intl.NumberFormat("en-IE");
const icons = {
  volume: "M4 20V10m6 10V4m6 16v-8m4 8H2",
  surface: "M4 4h16v16H4zM4 9h5M4 14h5M9 4v5M14 4v5",
  share: "M12 3v9l7 4a9 9 0 1 1-7-13z",
  quality: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4",
};
function Icon({ name }) {
  return (<svg className="kpi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>);
}
function Delta({ value, suffix = "% YoY" }) {
  if (value == null || !Number.isFinite(value)) return <span className="delta neutral">—</span>;
  const up = value >= 0;
  return <span className={`delta ${up ? "up" : "down"}`}>{up ? "▲" : "▼"} {Math.abs(value).toFixed(1)}{suffix}</span>;
}
export default function KpiCards({ total, prevTotal, avgSurface, prevAvgSurface, topShare, topName, suppressed, year, prevYear }) {
  const yoy = prevTotal ? ((total - prevTotal) / prevTotal) * 100 : null;
  const surfDelta = prevAvgSurface ? ((avgSurface - prevAvgSurface) / prevAvgSurface) * 100 : null;
  const maxBar = Math.max(total || 0, prevTotal || 0, 1);
  const cards = [
    { icon: "volume", label: `Known residential transactions · ${year}`, value: fmt.format(total), delta: <Delta value={yoy} />, foot: prevTotal ? `${fmt.format(prevTotal)} in ${prevYear} · lower bound` : "Lower bound — suppressed cells excluded",
      bars: prevTotal ? [{ y: prevYear, v: prevTotal }, { y: year, v: total }] : null, maxBar },
    { icon: "surface", label: "Avg surface per transaction", value: avgSurface ? `${avgSurface.toFixed(1)} m²` : "—", delta: <Delta value={surfDelta} />, foot: "Weighted by known transactions" },
    { icon: "share", label: "Market concentration", value: topShare != null ? `${topShare.toFixed(1)}%` : "—", delta: <span className="delta neutral">{topName || ""}</span>, foot: "Share of city held by the leading district" },
    { icon: "quality", label: "Suppressed small cells excluded", value: fmt.format(suppressed), delta: <span className="delta neutral">data quality</span>, foot: "Never counted as zero — totals stay honest" },
  ];
  return (
    <section className="kpi-grid" aria-label="Key performance indicators">
      {cards.map((c) => (
        <article className="kpi-card" key={c.label}>
          <div className="kpi-top"><Icon name={c.icon} />{c.delta}</div>
          <strong className="kpi-value">{c.value}</strong>
          <span className="kpi-label">{c.label}</span>
          {c.bars && (
            <div className="year-bars" aria-hidden="true">
              {c.bars.map((b) => (
                <div className="year-bar" key={b.y}><span>{b.y}</span><i style={{ width: `${Math.max(6, (b.v / c.maxBar) * 100)}%` }} /></div>
              ))}
            </div>
          )}
          <span className="kpi-foot">{c.foot}</span>
        </article>
      ))}
    </section>
  );
}
