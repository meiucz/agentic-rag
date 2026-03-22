const BASE_URL = "/api";

export async function queryExcel(question, sessionId = "default") {
  const res = await fetch(`${BASE_URL}/query`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, session_id: sessionId }),
  });
  if (!res.ok) { const err = await res.json(); throw new Error(err.detail || "Query failed"); }
  return res.json();
}

export async function fetchSchema() {
  const res = await fetch(`${BASE_URL}/schema`);
  if (!res.ok) throw new Error("Failed to load schema");
  return res.json();
}

export async function uploadExcel(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${BASE_URL}/upload`, { method: "POST", body: formData });
  if (!res.ok) { const err = await res.json(); throw new Error(err.detail || "Upload failed"); }
  return res.json();
}

export async function clearCache() {
  const res = await fetch(`${BASE_URL}/cache`, { method: "DELETE" });
  return res.json();
}

export async function detectChartType(question, results) {
  const res = await fetch(`${BASE_URL}/chart-type`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, results }),
  });
  if (!res.ok) return { chart: "none" };
  return res.json();
}

export async function fetchSuggestions(userQ, result) {
  const sRes = await fetch("/api/suggestions", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: userQ, answer: result.answer })
  });
  if (!sRes.ok) return [];
  return sRes.json();
}
