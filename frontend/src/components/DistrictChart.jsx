const fmt = new Intl.NumberFormat("en-IE");
// Schematic tile positions (col,row) approximating relative geography.
// Clearly labelled schematic in the UI — not a geographic map.
const TILES = { 8:[3,1], 7:[2,2], 9:[4,2], 5:[1,3], 6:[3,3], 10:[5,3], 4:[1,4], 2:[3,4], 3:[2,5], 1:[4,5] };
export default function DistrictChart({ districts, cityTotal, selected, onSelect }) {
  const rows = [...districts].filter((d) => d.knownTransactions).sort((a, b) => b.knownTransactions - a.knownTransactions);
  if (!rows.length) return null;
  const max = Math.max(...rows.map((r) => r.knownTransactions));
  return (
    <section className="panel district-panel" id="districts" aria-label="Transactions by district">
      <div className="panel-head">
        <div><p className="panel-eyebrow">District intelligence</p><h2>Where Barcelona transacts</h2></div>
        <p className="panel-note">Click a district to filter the ranking below.</p>
      </div>
      <div className="district-layout">
        <div className="bars">
          {rows.map((row, i) => {
            const share = cityTotal ? (row.knownTransactions / cityTotal) * 100 : 0;
            const active = String(selected) === String(row.districtCode);
            return (
              <button type="button" key={row.districtCode} className={`bar-row ${active ? "active" : ""}`}
                onClick={() => onSelect(active ? "" : String(row.districtCode))}
                aria-pressed={active} aria-label={`${row.districtName}: ${fmt.format(row.knownTransactions)} transactions, ${share.toFixed(1)} percent of city`}>
                <span className="bar-rank">{String(i + 1).padStart(2, "0")}</span>
                <span className="bar-main">
                  <span className="bar-labels"><strong>{row.districtName}</strong><em>{share.toFixed(1)}% of city · {row.avgSurfaceM2PerTransaction ? `${Number(row.avgSurfaceM2PerTransaction).toFixed(0)} m² avg` : "—"}</em></span>
                  <span className="bar-track"><i style={{ width: `${(row.knownTransactions / max) * 100}%`, transitionDelay: `${i * 45}ms` }} /></span>
                </span>
                <strong className="bar-value">{fmt.format(row.knownTransactions)}</strong>
              </button>
            );
          })}
        </div>
        <figure className="tilemap" aria-label="Schematic tile map of districts coloured by transaction volume">
          <div className="tile-grid">
            {rows.map((row) => {
              const [col, r] = TILES[row.districtCode] || [1, 1];
              const intensity = 0.18 + 0.82 * (row.knownTransactions / max);
              const active = String(selected) === String(row.districtCode);
              return (
                <button type="button" key={row.districtCode} className={`tile ${active ? "active" : ""}`}
                  style={{ gridColumn: col, gridRow: r, "--intensity": intensity }}
                  onClick={() => onSelect(active ? "" : String(row.districtCode))}
                  aria-pressed={active} title={`${row.districtName}: ${fmt.format(row.knownTransactions)}`}>
                  <strong>{fmt.format(row.knownTransactions)}</strong><span>{row.districtName}</span>
                </button>
              );
            })}
          </div>
          <figcaption>Schematic tile map — tiles show relative position and volume, not boundaries or area.</figcaption>
        </figure>
      </div>
    </section>
  );
}
