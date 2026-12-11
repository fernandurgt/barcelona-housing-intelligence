import { useEffect, useMemo, useState } from "react";
import {
  fetchMarketDistricts,
  fetchMarketNeighbourhoods,
  hasLiveApi,
} from "./api/client.js";
import DistrictChart from "./components/DistrictChart.jsx";
import KpiCards from "./components/KpiCards.jsx";
import MarketTable from "./components/MarketTable.jsx";
import snapshot from "./data/marketSnapshot.json";

const YEARS = snapshot.years;
const DEFAULT_YEAR = Math.max(...YEARS);

function snapshotView(year, districtCode) {
  const districts = snapshot.districtsByYear[String(year)] || [];
  const neighbourhoods = (snapshot.neighbourhoodsByYear[String(year)] || []).filter(
    (item) => !districtCode || item.districtCode === Number(districtCode),
  );
  return {
    districts: districtCode
      ? districts.filter((item) => item.districtCode === Number(districtCode))
      : districts,
    neighbourhoods,
  };
}

export default function App() {
  const [year, setYear] = useState(DEFAULT_YEAR);
  const [districtCode, setDistrictCode] = useState("");
  const [districts, setDistricts] = useState([]);
  const [neighbourhoods, setNeighbourhoods] = useState([]);
  const [status, setStatus] = useState("loading");
  const [mode, setMode] = useState(hasLiveApi ? "live" : "snapshot");
  const [notice, setNotice] = useState("");

  const districtOptions = useMemo(
    () => snapshot.districtsByYear[String(DEFAULT_YEAR)] || [],
    [],
  );

  async function load(nextYear = year, nextDistrict = districtCode) {
    setStatus("loading");
    setNotice("");
    if (hasLiveApi) {
      try {
        const [districtRows, neighbourhoodRows] = await Promise.all([
          fetchMarketDistricts(nextYear),
          fetchMarketNeighbourhoods(nextYear, nextDistrict),
        ]);
        setDistricts(
          nextDistrict
            ? districtRows.filter((item) => item.districtCode === Number(nextDistrict))
            : districtRows,
        );
        setNeighbourhoods(
          neighbourhoodRows.map((item) => ({ ...item, rank: item.cityRank })),
        );
        setMode("live");
        setStatus("ready");
        return;
      } catch (err) {
        setNotice(
          `Live API unavailable (${err.message}). Showing the official-data snapshot instead.`,
        );
      }
    }
    const view = snapshotView(nextYear, nextDistrict);
    setDistricts(view.districts);
    setNeighbourhoods(view.neighbourhoods);
    setMode("snapshot");
    setStatus("ready");
  }

  useEffect(() => {
    load(DEFAULT_YEAR, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retrievedDate = snapshot.retrievedAt?.slice(0, 10);

  return (
    <main className="shell">
      <header className="hero">
        <p className="eyebrow">Java · Python · Data Engineering · BI</p>
        <h1>Barcelona Housing Intelligence</h1>
        <p>
          Real residential market activity in Barcelona from official notarial
          transaction records — by district and neighbourhood. This dataset
          measures transaction volume and surface; it contains no prices.
        </p>
        <form
          className="filters"
          onSubmit={(event) => {
            event.preventDefault();
            load();
          }}
        >
          <label>
            Year
            <select
              value={year}
              onChange={(event) => {
                const nextYear = Number(event.target.value);
                setYear(nextYear);
                load(nextYear, districtCode);
              }}
            >
              {YEARS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            District
            <select
              value={districtCode}
              onChange={(event) => {
                setDistrictCode(event.target.value);
                load(year, event.target.value);
              }}
            >
              <option value="">All districts</option>
              {districtOptions.map((item) => (
                <option key={item.districtCode} value={item.districtCode}>
                  {item.districtName}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">Refresh</button>
        </form>
      </header>

      <p className="notice">
        {mode === "live"
          ? "Live data from the Spring Boot API (official Open Data BCN source)."
          : `Official-data snapshot retrieved ${retrievedDate} — real Open Data BCN records, not synthetic demo data.`}
      </p>
      {notice && (
        <p className="notice" role="alert">
          {notice}
        </p>
      )}

      {status === "loading" && <p className="state">Loading market data…</p>}
      {status === "ready" && districts.length === 0 && (
        <p className="state">No market data found for this filter.</p>
      )}
      {status === "ready" && districts.length > 0 && (
        <>
          <KpiCards districts={districts} neighbourhoods={neighbourhoods} year={year} />
          <DistrictChart districts={districts} />
          <MarketTable neighbourhoods={neighbourhoods} />
        </>
      )}

      <footer className="panel">
        <h2>Source &amp; licence</h2>
        <p>
          Data: {snapshot.source}, datasets {snapshot.datasets.join(" + ")},
          retrieved {retrievedDate} via {snapshot.retrievalMethod}. Licensed
          under{" "}
          <a href={snapshot.licenceUrl} target="_blank" rel="noreferrer">
            {snapshot.licence}
          </a>
          .
        </p>
        <p>{snapshot.caveat}</p>
        <p>
          Pipeline: Python ETL with data-quality checks and idempotent
          PostgreSQL loader · API: Java/Spring Boot · Code:{" "}
          <a
            href="https://github.com/fernandurgt/barcelona-housing-intelligence"
            target="_blank"
            rel="noreferrer"
          >
            github.com/fernandurgt/barcelona-housing-intelligence
          </a>
        </p>
      </footer>
    </main>
  );
}
