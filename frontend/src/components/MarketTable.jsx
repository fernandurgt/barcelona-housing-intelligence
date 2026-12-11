import { useMemo, useState } from "react";
const fmt = new Intl.NumberFormat("en-IE");
const SORTS = {
  transactions: (a, b) => (b.knownTransactions || 0) - (a.knownTransactions || 0),
  surface: (a, b) => (b.avgSurfaceM2PerTransaction || 0) - (a.avgSurfaceM2PerTransaction || 0),
  share: (a, b) => (b.shareOfCityPct || 0) - (a.shareOfCityPct || 0),
  name: (a, b) => a.neighbourhoodName.localeCompare(b.neighbourhoodName),
};
export default function MarketTable({ neighbourhoods }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("transactions");
  const [expanded, setExpanded] = useState(false);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...neighbourhoods]
      .filter((n) => !q || n.neighbourhoodName.toLowerCase().includes(q) || n.districtName.toLowerCase().includes(q))
      .sort(SORTS[sort]);
  }, [neighbourhoods, query, sort]);
  const visible = expanded ? rows : rows.slice(0, 15);
  const max = Math.max(...rows.map((r) => r.knownTransactions || 0), 1);
  if (!neighbourhoods.length) return <p className="state">No neighbourhoods found for this filter.</p>;
  return (
    <section className="panel" id="neighbourhoods" aria-label="Neighbourhood ranking">
      <div className="panel-head wrap">
        <div><p className="panel-eyebrow">Neighbourhood ranking</p><h2>73 neighbourhoods, ranked</h2></div>
        <div className="table-tools">
          <label className="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search neighbourhood or district…" aria-label="Search neighbourhood or district" />
          </label>
          <label className="sort-box">Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort neighbourhoods">
              <option value="transactions">Transactions</option>
              <option value="surface">Avg surface</option>
              <option value="share">Share of city</option>
              <option value="name">Name A–Z</option>
            </select>
          </label>
        </div>
      </div>
      {rows.length === 0 ? <p className="state">No neighbourhood matches “{query}”.</p> : (
        <ol className="rank-list">
          {visible.map((item) => (
            <li className="rank-row" key={item.neighbourhoodCode}>
              <span className={`rank-badge r${item.rank <= 3 ? item.rank : ""}`}>{item.rank}</span>
              <span className="rank-main">
                <strong>{item.neighbourhoodName}</strong>
                <em>{item.districtName}</em>
                <span className="rank-track" aria-hidden="true"><i style={{ width: `${((item.knownTransactions || 0) / max) * 100}%` }} /></span>
              </span>
              <span className="rank-metric"><strong>{item.knownTransactions != null ? fmt.format(item.knownTransactions) : "—"}</strong><em>transactions</em></span>
              <span className="rank-metric hide-sm"><strong>{item.avgSurfaceM2PerTransaction ? `${Number(item.avgSurfaceM2PerTransaction).toFixed(1)} m²` : "—"}</strong><em>avg surface</em></span>
              <span className="rank-metric hide-sm"><strong>{item.shareOfCityPct != null ? `${Number(item.shareOfCityPct).toFixed(2)}%` : "—"}</strong><em>of city</em></span>
            </li>
          ))}
        </ol>
      )}
      {rows.length > 15 && (
        <button type="button" className="ghost-btn" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
          {expanded ? "Show top 15" : `Show all ${rows.length} neighbourhoods`}
        </button>
      )}
    </section>
  );
}
