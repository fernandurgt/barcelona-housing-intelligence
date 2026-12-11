// Live API is opt-in: when VITE_API_BASE_URL is set (e.g. the Render
// backend URL + /api), the dashboard reads official market data from the
// Spring Boot API. Otherwise it renders the committed Open Data BCN
// snapshot, so the static GitHub Pages demo always shows real data.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export const hasLiveApi = API_BASE_URL.length > 0;

async function getJson(path) {
  const response = await fetch(`${API_BASE_URL}${path}`);
  if (!response.ok) {
    throw new Error(`API request failed (${response.status})`);
  }
  return response.json();
}

export async function fetchMarketDistricts(year) {
  return getJson(`/market/districts?year=${year}`);
}

export async function fetchMarketNeighbourhoods(year, districtCode) {
  const params = new URLSearchParams({ year, limit: 73 });
  if (districtCode) params.set("districtCode", districtCode);
  return getJson(`/market/neighbourhoods?${params.toString()}`);
}

export async function fetchProperties({ district = "", page = 0, size = 20 } = {}) {
  const params = new URLSearchParams({ page, size });
  if (district) params.set("district", district);
  return getJson(`/properties?${params.toString()}`);
}
