import { contrast } from "./color.js";

const NAMED = { white: "#ffffff", black: "#000000", red: "#ff0000", green: "#008000", blue: "#0000ff", yellow: "#ffff00", orange: "#ffa500", purple: "#800080", pink: "#ffc0cb", gray: "#808080", grey: "#808080", silver: "#c0c0c0", navy: "#000080", teal: "#008080", maroon: "#800000", lime: "#00ff00", aqua: "#00ffff", fuchsia: "#ff00ff", olive: "#808000", brown: "#a52a2a", gold: "#ffd700", crimson: "#dc143c", indigo: "#4b0082", violet: "#ee82ee", coral: "#ff7f50", tomato: "#ff6347", salmon: "#fa8072", whitesmoke: "#f5f5f5", lightgray: "#d3d3d3", lightgrey: "#d3d3d3", darkgray: "#a9a9a9", dimgray: "#696969" };
const NAME_RE = new RegExp(`\\b(${Object.keys(NAMED).join("|")})\\b`, "gi");
const TOKEN_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g;
const COLOR_PROP_RE = /((?:^|[;{\s])(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|stop-color|text-decoration-color|caret-color)\s*:\s*)([^;}{]*)/gi;

const hex2 = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");
export const toHex = ({ r, g, b }) => "#" + hex2(r) + hex2(g) + hex2(b);
export function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return { h, s, l };
}
export function hslToRgb({ h, s, l }) {
  h = ((h % 360) + 360) % 360;
  const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return { r: f(0), g: f(8), b: f(4) };
}
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
const hexRgb = (h) => ({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) });

export function parseColor(str) {
  if (!str) return null;
  const s = str.trim().toLowerCase();
  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  let m;
  if ((m = s.match(/^#([0-9a-f]{3,8})$/))) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    return { ...hexRgb("#" + h), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  if ((m = s.match(/^rgba?\(([^)]+)\)$/))) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean), v = (x) => (x.endsWith("%") ? (parseFloat(x) / 100) * 255 : parseFloat(x));
    if (p.length < 3) return null;
    return { r: v(p[0]), g: v(p[1]), b: v(p[2]), a: p[3] === undefined ? 1 : p[3].endsWith("%") ? parseFloat(p[3]) / 100 : parseFloat(p[3]) };
  }
  if ((m = s.match(/^hsla?\(([^)]+)\)$/))) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean);
    if (p.length < 3) return null;
    return { ...hslToRgb({ h: parseFloat(p[0]), s: parseFloat(p[1]) / 100, l: parseFloat(p[2]) / 100 }), a: p[3] === undefined ? 1 : p[3].endsWith("%") ? parseFloat(p[3]) / 100 : parseFloat(p[3]) };
  }
  if (NAMED[s]) return { ...hexRgb(NAMED[s]), a: 1 };
  return null;
}
const out = (c, a) => (a >= 0.999 ? toHex(c) : `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${+a.toFixed(3)})`);

export function analyze(doc) {
  const win = doc.defaultView, items = new Map();
  const add = (c, w) => { if (!c || c.a < 0.3 || !(w > 0)) return; const k = toHex(c); const e = items.get(k) || { hex: k, rgb: { r: c.r, g: c.g, b: c.b }, w: 0 }; e.w += w; items.set(k, e); };
  const area = Math.max(1, win.innerWidth * Math.max(doc.documentElement.scrollHeight, win.innerHeight));
  for (const el of doc.querySelectorAll("body, body *")) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|LINK|META)$/.test(el.tagName)) continue;
    const cs = win.getComputedStyle(el);
    if (cs.display === "none") continue;
    const a = (el.offsetWidth * el.offsetHeight) / area * 100;
    add(parseColor(cs.backgroundColor), a + 0.2);
    const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join("");
    if (txt) add(parseColor(cs.color), (txt.length * parseFloat(cs.fontSize || 16)) / 40);
    if (parseFloat(cs.borderTopWidth) > 0) add(parseColor(cs.borderTopColor), 0.3);
    if (/gradient/.test(cs.backgroundImage)) (cs.backgroundImage.match(/rgba?\([^)]*\)/g) || []).forEach((t) => add(parseColor(t), (a * 0.8) / 2));
    if (el.namespaceURI?.includes("svg")) { add(parseColor(cs.fill), 0.4); add(parseColor(cs.stroke), 0.2); }
  }
  const body = parseColor(win.getComputedStyle(doc.body).backgroundColor), html = parseColor(win.getComputedStyle(doc.documentElement).backgroundColor);
  const pageBg = (body && body.a > 0.3 ? body : html && html.a > 0.3 ? html : { r: 255, g: 255, b: 255, a: 1 });
  return { items: [...items.values()].sort((x, y) => y.w - x.w), pageBg, pageDark: rgbToHsl(pageBg).l < 0.4 };
}

const isNeutral = ({ s, l }) => s < 0.16 || l < 0.05 || l > 0.965;

export function makeMapper(model, roles, opts = {}) {
  const { neutrals = true, invert = false } = opts;
  const dark = hexRgb(roles.text), light = hexRgb(roles.background);
  const strongOf = (x) => x.s >= 0.3 && x.l > 0.15 && x.l < 0.85;
  const clusters = [];
  for (const it of model.items) {
    const hsl = rgbToHsl(it.rgb);
    if (isNeutral(hsl)) continue;
    let c = clusters.find((k) => hueDist(k.h, hsl.h) < 28);
    if (!c) clusters.push((c = { h: hsl.h, rank: 0, members: [] }));
    c.members.push({ ...hsl, w: it.w });
    if (strongOf(hsl)) c.rank += it.w;
  }
  let pool = clusters.filter((c) => c.rank > 0);
  if (!pool.length) pool = clusters.map((c) => ({ ...c, rank: c.members.reduce((n, m) => n + m.w, 0) }));
  pool.sort((a, b) => b.rank - a.rank);
  const roleHex = [roles.primary, roles.accent, roles.secondary];
  const top = pool.slice(0, 3);
  top.forEach((c, i) => {
    const mids = c.members.filter(strongOf).sort((a, b) => b.w - a.w);
    const ref = mids[0] || [...c.members].sort((a, b) => b.w - a.w)[0];
    c.h = ref.h; c.s = ref.s; c.l = ref.l;
    c.role = rgbToHsl(hexRgb(roleHex[i]));
  });

  return (c) => {
    const hsl = rgbToHsl(c);
    if (isNeutral(hsl)) {
      if (!neutrals) return c;
      const t = invert ? 1 - hsl.l : hsl.l;
      return mix(dark, light, Math.pow(t, 0.9));
    }
    if (!top.length) return c;
    const k = top.reduce((best, x) => (hueDist(x.h, hsl.h) < hueDist(best.h, hsl.h) ? x : best), top[0]);
    const rr = k.role;
    const l = hsl.l >= k.l ? rr.l + ((hsl.l - k.l) / Math.max(1 - k.l, 0.05)) * (0.97 - rr.l) : rr.l * (hsl.l / Math.max(k.l, 0.05));
    return hslToRgb({ h: rr.h, s: clamp(rr.s * clamp(hsl.s / Math.max(k.s, 0.05), 0.5, 1.12), 0.04, 1), l: clamp(l, 0.03, 0.97) });
  };
}
export const mapHex = (mapper, hex) => toHex(mapper(hexRgb(hex)));

function rewriteCss(css, mapper) {
  const urls = [];
  let t = css.replace(/url\([^)]*\)/gi, (m) => { urls.push(m); return `\u0000${urls.length - 1}\u0000`; });
  t = t.replace(COLOR_PROP_RE, (m, head, val) => head + val.replace(NAME_RE, (n) => out(mapper(hexRgb(NAMED[n.toLowerCase()])), 1)));
  t = t.replace(TOKEN_RE, (tok) => { const c = parseColor(tok); return c && c.a > 0 ? out(mapper(c), c.a) : tok; });
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => urls[+i]);
}
export function rewriteHtml(html, mapper) {
  return html
    .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, a, css, c) => a + rewriteCss(css, mapper) + c)
    .replace(/(\sstyle\s*=\s*)(["'])(.*?)\2/gis, (_, a, q, css) => a + q + rewriteCss(css, mapper) + q)
    .replace(/(\s(?:fill|stroke|stop-color|bgcolor|color|text|link|vlink|alink)\s*=\s*)(["'])(.*?)\2/gi, (m, a, q, v) => { const c = parseColor(v); return c && c.a > 0 ? a + q + out(mapper(c), c.a) + q : m; });
}

export function prepareSite(files) {
  const html = files.find((f) => /\.html?$/i.test(f.name));
  if (!html) return null;
  const base = (p) => p.split(/[?#]/)[0].split("/").pop().toLowerCase();
  const css = Object.fromEntries(files.filter((f) => /\.css$/i.test(f.name)).map((f) => [f.name.toLowerCase(), f.text]));
  const img = Object.fromEntries(files.filter((f) => f.dataUrl).map((f) => [f.name.toLowerCase(), f.dataUrl]));
  const swapImg = (s) => s.replace(/(src\s*=\s*["']|url\(\s*["']?)([^"')]+)/gi, (m, a, p) => (img[base(p)] ? a + img[base(p)] : m));
  let text = html.text.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    return /stylesheet/i.test(tag) && href && css[base(href)] != null ? `<style data-from="${base(href)}">${swapImg(css[base(href)])}</style>` : tag;
  });
  return { name: html.name, html: swapImg(text), cssFiles: Object.keys(css), images: Object.keys(img) };
}

export function finalize(origDoc, themedDoc, mapper, roles) {
  const ow = origDoc.defaultView, tw = themedDoc.defaultView;
  const A = [...origDoc.querySelectorAll("body, body *")], B = [...themedDoc.querySelectorAll("body, body *")];
  let overrides = 0, fixes = 0;
  if (A.length === B.length) {
    A.forEach((a, i) => {
      const b = B[i]; if (a.tagName !== b.tagName || /^(SCRIPT|STYLE)$/.test(b.tagName)) return;
      const ca = ow.getComputedStyle(a), cb = tw.getComputedStyle(b);
      [["color", "color"], ["backgroundColor", "background-color"], ["borderTopColor", "border-color"]].forEach(([prop, css]) => {
        if (prop === "borderTopColor" && !(parseFloat(cb.borderTopWidth) > 0)) return;
        const o = parseColor(ca[prop]); if (!o || o.a < 0.05) return;
        if (ca[prop] === cb[prop]) { const m = mapper(o); if (toHex(m) !== toHex(o)) { b.style.setProperty(css, out(m, o.a), "important"); overrides++; } }
      });
    });
  }
  const choices = [roles.text, roles.background, "#FFFFFF", "#111111"];
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const cs = tw.getComputedStyle(e), bi = cs.backgroundImage || "";
      if (/gradient/.test(bi)) {
        const cols = (bi.match(/rgba?\([^)]*\)/g) || []).map(parseColor).filter((c) => c && c.a > 0.5);
        if (cols.length) return toHex({ r: cols.reduce((n, c) => n + c.r, 0) / cols.length, g: cols.reduce((n, c) => n + c.g, 0) / cols.length, b: cols.reduce((n, c) => n + c.b, 0) / cols.length });
      } else if (/url\(/.test(bi)) return null;
      const c = parseColor(cs.backgroundColor); if (c && c.a > 0.6) return toHex(c);
    }
    return toHex(model0(origDoc));
  };
  for (const el of B) {
    if (/^(SCRIPT|STYLE)$/.test(el.tagName)) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = tw.getComputedStyle(el), fg = parseColor(cs.color); if (!fg) continue;
    const bg = bgOf(el); if (!bg) continue;
    const px = parseFloat(cs.fontSize) || 16, large = px >= 24 || (parseInt(cs.fontWeight, 10) >= 700 && px >= 18.66);
    const ratio = contrast(toHex(fg), bg);
    if (ratio < (large ? 3 : 4)) { const best = choices.reduce((p, c) => (contrast(c, bg) > contrast(p, bg) ? c : p), choices[0]); el.style.setProperty("color", best, "important"); fixes++; }
  }
  return { overrides, fixes };
}
const model0 = (doc) => parseColor(doc.defaultView.getComputedStyle(doc.body).backgroundColor) || { r: 255, g: 255, b: 255 };
