import { api } from "./api.js";

let S = { counts: {}, recent: {}, mine: new Set() };
export async function initLikes() {
  try { const s = await api("/likes/summary", { quiet: true }); S = { counts: s.counts, recent: s.recent, mine: new Set(s.mine) }; } catch { /* guests / server down: no likes */ }
}
export const likeCount = (id) => S.counts[id] || 0;
export const isLiked = (id) => S.mine.has(id);
export const recentLikes = (id) => S.recent[id] || 0;
export const allLikeCounts = () => S.counts;
export const likedPalettes = () => api("/likes/mine");

export async function toggleLike(p) {
  const was = S.mine.has(p.id);
  const r = was ? await api(`/likes/${encodeURIComponent(p.id)}`, { method: "DELETE" })
                : await api("/likes", { method: "POST", body: { palette_key: p.id, name: p.name, colors: p.colors, style: p.style, harmony: p.harmony } });
  was ? S.mine.delete(p.id) : S.mine.add(p.id);
  r.count ? (S.counts[p.id] = r.count) : delete S.counts[p.id];
  return !was;
}
export const fmtCount = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(".0", "") + "K" : String(n));
