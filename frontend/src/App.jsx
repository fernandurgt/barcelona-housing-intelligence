import { useEffect, useState } from "react";
import { fetchProperties } from "./api/client.js";
import DistrictChart from "./components/DistrictChart.jsx";
import KpiCards from "./components/KpiCards.jsx";
import PropertyTable from "./components/PropertyTable.jsx";

const DEMO_PROPERTIES = [
  {
    id: "demo-1",
    title: "Synthetic demo flat in Eixample",
    district: "Eixample",
    priceEur: 540000,
    surfaceM2: 92,
    pricePerM2: 5869.57,
    rooms: 3,
  },
  {
    id: "demo-2",
    title: "Synthetic demo studio in Gràcia",
    district: "Gràcia",
    priceEur: 285000,
    surfaceM2: 54,
    pricePerM2: 5277.78,
    rooms: 1,
  },
];

export default function App() {
  const [properties, setProperties] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [district, setDistrict] = useState("");
  const [usingDemo, setUsingDemo] = useState(false);

  async function load(nextDistrict = district) {
    setStatus("loading");
    setError("");
    setUsingDemo(false);
    try {
      const page = await fetchProperties({ district: nextDistrict });
      setProperties(page.content || []);
      setStatus("ready");
    } catch (err) {
      setError(err.message || "Could not load properties");
      setStatus("error");
    }
  }

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="shell">
      <header className="hero">
        <p className="eyebrow">Java · Python AI · Data Engineering · BI</p>
        <h1>Barcelona Housing Intelligence</h1>
        <p>
          Secure APIs and reliable data products for understanding housing prices by district.
          Demo data is synthetic until an official open-data source is integrated.
        </p>
        <form
          className="filters"
          onSubmit={(event) => {
            event.preventDefault();
            load();
          }}
        >
          <label>
            District
            <input
              value={district}
              onChange={(event) => setDistrict(event.target.value)}
              placeholder="Eixample"
            />
          </label>
          <button type="submit">Search</button>
        </form>
      </header>

      {usingDemo && <p className="notice">Showing clearly labelled synthetic demo data.</p>}
      {status === "loading" && <p className="state">Loading properties…</p>}
      {status === "error" && (
        <section className="state error" role="alert">
          <h2>API unavailable</h2>
          <p>{error}. Start the backend or preview the interface with synthetic demo data.</p>
          <button
            type="button"
            onClick={() => {
              setProperties(DEMO_PROPERTIES);
              setUsingDemo(true);
              setStatus("ready");
            }}
          >
            Load synthetic demo
          </button>
        </section>
      )}
      {status === "ready" && properties.length === 0 && (
        <p className="state">No properties found for this filter yet.</p>
      )}
      {status === "ready" && properties.length > 0 && (
        <>
          <KpiCards properties={properties} />
          <DistrictChart properties={properties} />
          <PropertyTable properties={properties} />
        </>
      )}
    </main>
  );
}
