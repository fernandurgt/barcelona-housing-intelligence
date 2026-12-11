import { useEffect, useMemo, useRef, useState } from "react";
import { fetchMarketDistricts, fetchMarketNeighbourhoods, hasLiveApi } from "./api/client.js";
import DistrictChart from "./components/DistrictChart.jsx";
import KpiCards from "./components/KpiCards.jsx";
import MarketTable from "./components/MarketTable.jsx";
import snapshot from "./data/marketSnapshot.json";

const YEARS = snapshot.years;
const DEFAULT_YEAR = Math.max(...YEARS);
const fmt = new Intl.NumberFormat("en-IE");

function snapshotView(year, districtCode) {
  const districts = snapshot.districtsByYear[String(year)] || [];
  const neighbourhoods = (snapshot.neighbourhoodsByYear[String(year)] || []).filter(
    (item) => !districtCode || item.districtCode === Number(districtCode),
  );
  return {
    allDistricts: districts,
    districts: districtCode ? districts.filter((d) => d.districtCode === Number(districtCode)) : districts,
    neighbourhoods,
  };
}
function totals(districts) {
  const total = districts.reduce((s, d) => s + (d.knownTransactions || 0), 0);
  const suppressed = districts.reduce((s, d) => s + (d.suppressedCells || 0), 0);
  const w = districts.reduce((a, d) => {
    if (d.avgSurfaceM2PerTransaction && d.knownTransactions) {
      a.surface += d.avgSurfaceM2PerTransaction * d.knownTransactions;
      a.tx += d.knownTransactions;
    }
    return a;
  }, { surface: 0, tx: 0 });
  return { total, suppressed, avgSurface: w.tx ? w.surface / w.tx : null };
}
function useCountUp(value, duration = 1100) {
  const [display, setDisplay] = useState(value);
  const prev = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setDisplay(value); prev.current = value; return; }
    const from = prev.current; const start = performance.now(); let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick); else prev.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return display;
}

export default function App() {
  const [year, setYear] = useState(DEFAULT_YEAR);
  const [districtCode, setDistrictCode] = useState("");
  const [allDistricts, setAllDistricts] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [neighbourhoods, setNeighbourhoods] = useState([]);
  const [status, setStatus] = useState("loading");
  const [mode, setMode] = useState(hasLiveApi ? "live" : "snapshot");
  const [notice, setNotice] = useState("");

  const districtOptions = useMemo(() => snapshot.districtsByYear[String(DEFAULT_YEAR)] || [], []);
  const prevYear = YEARS.filter((y) => y < year).sort((a, b) => b - a)[0] || null;
  const prevDistricts = useMemo(() => {
    if (!prevYear) return [];
    const rows = snapshot.districtsByYear[String(prevYear)] || [];
    return districtCode ? rows.filter((d) => d.districtCode === Number(districtCode)) : rows;
  }, [prevYear, districtCode]);

  async function load(nextYear = year, nextDistrict = districtCode) {
    setStatus("loading"); setNotice("");
    if (hasLiveApi) {
      try {
        const [districtRows, neighbourhoodRows] = await Promise.all([
          fetchMarketDistricts(nextYear),
          fetchMarketNeighbourhoods(nextYear, nextDistrict),
        ]);
        setAllDistricts(districtRows);
        setDistricts(nextDistrict ? districtRows.filter((d) => d.districtCode === Number(nextDistrict)) : districtRows);
        setNeighbourhoods(neighbourhoodRows.map((n) => ({ ...n, rank: n.cityRank })));
        setMode("live"); setStatus("ready"); return;
      } catch (err) {
        setNotice(`Live API unavailable (${err.message}). Showing the official-data snapshot instead.`);
      }
    }
    const view = snapshotView(nextYear, nextDistrict);
    setAllDistricts(view.allDistricts); setDistricts(view.districts); setNeighbourhoods(view.neighbourhoods);
    setMode("snapshot"); setStatus("ready");
  }
  useEffect(() => { load(DEFAULT_YEAR, ""); /* eslint-disable-next-line */ }, []);

  const city = totals(allDistricts);
  const current = totals(districts);
  const previous = totals(prevDistricts);
  const headline = useCountUp(city.total);
  const sorted = [...allDistricts].sort((a, b) => (b.knownTransactions || 0) - (a.knownTransactions || 0));
  const top = sorted[0];
  const insights = useMemo(() => {
    if (!allDistricts.length) return [];
    const prevByCode = Object.fromEntries((snapshot.districtsByYear[String(prevYear)] || []).map((d) => [d.districtCode, d]));
    const growth = allDistricts.map((d) => {
      const p = prevByCode[d.districtCode];
      return p?.knownTransactions ? { ...d, growth: ((d.knownTransactions - p.knownTransactions) / p.knownTransactions) * 100 } : null;
    }).filter(Boolean).sort((a, b) => b.growth - a.growth)[0];
    const largest = [...allDistricts].filter((d) => d.avgSurfaceM2PerTransaction).sort((a, b) => b.avgSurfaceM2PerTransaction - a.avgSurfaceM2PerTransaction)[0];
    const top3Share = city.total ? (sorted.slice(0, 3).reduce((s, d) => s + d.knownTransactions, 0) / city.total) * 100 : 0;
    const topHood = [...(snapshot.neighbourhoodsByYear[String(year)] || [])].sort((a, b) => (a.rank || 99) - (b.rank || 99))[0];
    return [
      top && { k: "Leading district", v: top.districtName, d: `${fmt.format(top.knownTransactions)} known transactions — ${city.total ? ((top.knownTransactions / city.total) * 100).toFixed(1) : "—"}% of the city in ${year}.` },
      growth && prevYear && { k: "Fastest growth", v: `${growth.districtName} ${growth.growth >= 0 ? "+" : ""}${growth.growth.toFixed(1)}%`, d: `Known transactions vs ${prevYear}, the strongest district momentum.` },
      largest && { k: "Largest homes transacted", v: `${largest.districtName} · ${Number(largest.avgSurfaceM2PerTransaction).toFixed(0)} m²`, d: "Highest average surface per transaction — composition-sensitive, not a typical dwelling." },
      topHood && { k: "Busiest neighbourhood", v: topHood.neighbourhoodName, d: `${fmt.format(topHood.knownTransactions)} transactions in ${topHood.districtName}; top 3 districts hold ${top3Share.toFixed(1)}% of activity.` },
    ].filter(Boolean);
  }, [allDistricts, prevYear, year, city.total, sorted, top]);

  const retrievedDate = snapshot.retrievedAt?.slice(0, 10);
  const selectDistrict = (code) => { setDistrictCode(code); load(year, code); };

  return (
    <div className="page">
      <div className="aurora" aria-hidden="true" />
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Barcelona Housing Intelligence home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32"><path d="M8 24V13l8-6 8 6v11h-5.5v-6.5h-5V24z" /></svg>
          </span>
          <span>Barcelona<em>Housing Intelligence</em></span>
        </a>
        <nav className="topnav" aria-label="Sections">
          <a href="#districts">Districts</a><a href="#neighbourhoods">Neighbourhoods</a><a href="#method">Method</a>
        </nav>
        <div className="top-actions">
          <span className={`mode-badge ${mode}`}><i aria-hidden="true" />{mode === "live" ? "Live API" : "Official snapshot"}</span>
          <a className="github-btn" href="https://github.com/fernandurgt/barcelona-housing-intelligence" target="_blank" rel="noreferrer">GitHub ↗</a>
        </div>
      </header>

      <main className="shell" id="top">
        <section className="hero">
          <p className="eyebrow"><span aria-hidden="true" /> Official data · Ajuntament de Barcelona · CC BY 4.0</p>
          <h1>The pulse of Barcelona&rsquo;s<br /><span className="grad">housing market.</span></h1>
          <p className="hero-sub">
            Real residential transactions from notarial records — volume and surface across
            10 districts and 73 neighbourhoods. No prices in this dataset, no synthetic demo data:
            every number traces back to an official source.
          </p>
          <div className="hero-metric">
            <div>
              <strong aria-label={`${fmt.format(city.total)} known residential transactions in ${year}`}>{fmt.format(headline)}</strong>
              <span>known residential transactions in {year} <em>(lower bound)</em></span>
            </div>
            <div className="segmented" role="group" aria-label="Select year">
              {YEARS.map((y) => (
                <button key={y} type="button" className={y === year ? "active" : ""} aria-pressed={y === year}
                  onClick={() => { setYear(y); load(y, districtCode); }}>{y}</button>
              ))}
            </div>
          </div>
          <div className="district-pills" role="group" aria-label="Filter by district">
            <button type="button" className={!districtCode ? "active" : ""} aria-pressed={!districtCode} onClick={() => selectDistrict("")}>All districts</button>
            {districtOptions.map((d) => (
              <button key={d.districtCode} type="button" className={String(districtCode) === String(d.districtCode) ? "active" : ""}
                aria-pressed={String(districtCode) === String(d.districtCode)} onClick={() => selectDistrict(String(d.districtCode))}>{d.districtName}</button>
            ))}
          </div>
          <p className="mode-note">
            {mode === "live"
              ? "Live data from the Spring Boot API over the official Open Data BCN source."
              : `Official-data snapshot retrieved ${retrievedDate} — real Open Data BCN records, not synthetic demo data.`}
          </p>
          {notice && <p className="notice" role="alert">{notice}</p>}
        </section>

        {status === "loading" && (
          <div className="skeleton-wrap" role="status" aria-label="Loading market data">
            <div className="skeleton tall" /><div className="skeleton" /><div className="skeleton" />
          </div>
        )}
        {status === "ready" && districts.length === 0 && <p className="state">No market data found for this filter.</p>}
        {status === "ready" && districts.length > 0 && (
          <>
            <KpiCards total={current.total} prevTotal={previous.total || null} avgSurface={current.avgSurface}
              prevAvgSurface={previous.avgSurface} topShare={top && city.total ? (top.knownTransactions / city.total) * 100 : null}
              topName={top?.districtName} suppressed={current.suppressed} year={year} prevYear={prevYear} />
            <section className="insights" aria-label="Key insights">
              {insights.map((ins) => (
                <article className="insight-card" key={ins.k}><p>{ins.k}</p><strong>{ins.v}</strong><span>{ins.d}</span></article>
              ))}
            </section>
            <DistrictChart districts={allDistricts} cityTotal={city.total} selected={districtCode} onSelect={selectDistrict} />
            <MarketTable neighbourhoods={neighbourhoods} />
          </>
        )}

        <footer className="footer" id="method">
          <div className="footer-grid">
            <div>
              <p className="panel-eyebrow">Source &amp; licence</p>
              <h2>Traceable by design</h2>
              <p>Data: {snapshot.source}, datasets <code>{snapshot.datasets.join(" + ")}</code>, retrieved {retrievedDate} via {snapshot.retrievalMethod}. Licensed under{" "}
                <a href={snapshot.licenceUrl} target="_blank" rel="noreferrer">{snapshot.licence}</a>.</p>
              <p>{snapshot.caveat}</p>
            </div>
            <div>
              <p className="panel-eyebrow">Methodology</p>
              <ul>
                <li>Python ETL with suppression-aware parsing and data-quality checks</li>
                <li>Idempotent PostgreSQL loader with full ingestion provenance</li>
                <li>Java/Spring Boot API with analytical SQL views and window functions</li>
                <li>Power BI package with DAX measures over the same governed data</li>
              </ul>
            </div>
            <div>
              <p className="panel-eyebrow">Built by</p>
              <p className="author">Fernando Silva</p>
              <p>Backend Java/Spring Boot · Python AI integration · Data engineering</p>
              <a className="github-btn" href="https://github.com/fernandurgt/barcelona-housing-intelligence" target="_blank" rel="noreferrer">Explore the code ↗</a>
            </div>
          </div>
          <p className="footer-base">Barcelona Housing Intelligence · Official data, honest caveats, production-grade engineering.</p>
        </footer>
      </main>
    </div>
  );
}
