let onAuthLost = () => {};
export const setAuthLostHandler = (fn) => { onAuthLost = fn; };

function message(data, fallback) {
  const d = data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d) && d[0]?.msg) return d[0].msg.replace(/^Value error,\s*/, "");
  return fallback;
}

export async function api(path, { method = "GET", body, quiet = false } = {}) {
  let res;
  try {
    res = await fetch("/api" + path, { method, credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  } catch {
    const e = new Error("Can't reach the ThemeMint server. Is the backend running?"); e.network = true; throw e;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !quiet && !path.startsWith("/auth/")) onAuthLost();
    const e = new Error(message(data, `Something went wrong (${res.status}).`)); e.status = res.status; throw e;
  }
  return data;
}
