const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export async function fetchProperties({ district = "", page = 0, size = 20 } = {}) {
  const params = new URLSearchParams({ page, size });
  if (district) params.set("district", district);

  const response = await fetch(`${API_BASE_URL}/properties?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`API request failed (${response.status})`);
  }
  return response.json();
}
