import { api } from "./api.js";
import { colorName } from "./convert.js";
import { usageHint } from "./color.js";

export const DEFAULT = { colors: ["#5B3FD6", "#3FB28F", "#F4B942", "#F2F5F9", "#1F2A3A"], harmony: "Analogous", style: "Modern" };
const read = () => { try { return JSON.parse(sessionStorage.getItem("tm_current")); } catch { return null; } };

export const getCurrent = () => { const c = read(); return c && Array.isArray(c.colors) && c.colors.length === 5 ? c : DEFAULT; };
export const setCurrent = (colors, meta = {}) => sessionStorage.setItem("tm_current", JSON.stringify({ colors, harmony: meta.harmony || "Analogous", style: meta.style || "Modern", category_id: meta.category_id ?? null, rule_id: meta.rule_id ?? null, design: meta.design_config || meta.design || null }));
export const openIn = (page, colors, meta = {}) => { setCurrent(colors, meta); location.assign(page); };

export const listSaved = () => api("/themes");
export const updateSaved = (id, name) => api(`/themes/${id}`, { method: "PATCH", body: { name } });
export const removeSaved = (id) => api(`/themes/${id}`, { method: "DELETE" });
export const addSaved = (t) => api("/themes", { method: "POST", body: { ...t, colors: t.colors.map((hex) => ({ hex, name: colorName(hex), usage: usageHint(hex) })) } });
