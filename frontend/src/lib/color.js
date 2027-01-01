
export const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

export const rgbToHex = ({ r, g, b }) =>
  "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();

export function hexToHsl(hex) {
  let { r, g, b } = hexToRgb(hex);
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  return rgbToHex({ r: f(0), g: f(8), b: f(4) });
}

export const HARMONY = {
  Analogous: [0, 30, -30, 60, -60],
  Complementary: [0, 180, 0, 180, 0],
  Triadic: [0, 120, 240, 0, 120],
  "Split Complementary": [0, 150, 210, 0, 150],
  Tetradic: [0, 90, 180, 270, 0],
  Monochromatic: [0, 0, 0, 0, 0],
};
export const HARMONIES = Object.keys(HARMONY);

export const STYLE = {
  Modern: { s: [55, 75], l: [40, 60] },
  Nature: { s: [30, 50], l: [35, 55] },
  Pastel: { s: [45, 70], l: [75, 88] },
  Vintage: { s: [25, 45], l: [40, 60] },
  Minimal: { s: [5, 20], l: [30, 92] },
  Vibrant: { s: [80, 95], l: [45, 58] },
  Professional: { s: [35, 60], l: [25, 50] },
};
export const STYLES = Object.keys(STYLE);

const lerp = (a, b, t) => a + (b - a) * t;

export function generatePalette({ base, harmony, style, current = [], locked = [] }) {
  const { h } = hexToHsl(base);
  const { s, l } = STYLE[style];
  const jitter = () => Math.random() * 10 - 5;
  return HARMONY[harmony].map((offset, i) => {
    if (locked[i] && current[i]) return current[i];
    if (i === 0) return base.toUpperCase();
    const t = i / 4;
    const light = harmony === "Monochromatic" ? lerp(l[0] - 10, l[1] + 15, t) : lerp(l[1], l[0], t);
    return hslToHex(h + offset + jitter(), lerp(s[0], s[1], Math.random()), Math.max(8, Math.min(95, light + jitter())));
  });
}

export function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const c = [r, g, b].map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

export const wcag = (r) => (r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA Large" : "Fail");

export const textOn = (bg) => (contrast(bg, "#FFFFFF") >= contrast(bg, "#111111") ? "#FFFFFF" : "#111111");

export const shades = (hex) => {
  const { h, s } = hexToHsl(hex);
  return [90, 75, 60, 45, 30, 15].map((l) => hslToHex(h, s, l));
};

export function toRoles(p) {
  const byLight = [...p].sort((a, b) => luminance(b) - luminance(a));
  const mixHex = (a, b, t) => { const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t }); };
  const background = hexToHsl(byLight[0]).l >= 85 ? byLight[0] : mixHex(byLight[0], "#FFFFFF", 0.9);
  const text = byLight[byLight.length - 1];
  const mid = byLight.slice(0, -1).filter((c) => c !== byLight[0] || hexToHsl(c).l < 85).sort((a, b) => contrast(b, background) - contrast(a, background));
  const primary = mid[0];
  const [accent, secondary] = hexToHsl(mid[1]).s >= hexToHsl(mid[2]).s ? [mid[1], mid[2]] : [mid[2], mid[1]];
  return { primary, secondary, accent, background, text };
}

export function suitabilityScore(p, style) {
  const r = toRoles(p);
  const read = Math.min(contrast(r.text, r.background) / 7, 1) * 50;
  const btn = Math.min(contrast(r.primary, textOn(r.primary)) / 4.5, 1) * 20;
  const lights = p.map((c) => hexToHsl(c).l);
  const spread = Math.min((Math.max(...lights) - Math.min(...lights)) / 60, 1) * 15;
  const { s } = STYLE[style];
  const fit = p.filter((c) => { const x = hexToHsl(c).s; return x >= s[0] - 10 && x <= s[1] + 10; }).length / p.length * 15;
  return Math.round(read + btn + spread + fit);
}

export const usageHint = (hex) => {
  const { l, s } = hexToHsl(hex);
  if (l > 85) return "Page background, cards";
  if (l < 22) return "Body text, footer";
  if (s > 60) return "Buttons, links, highlights";
  return "Headings, borders, sections";
};

export function exportCss(p) {
  const r = toRoles(p);
  return `:root {\n${Object.entries(r).map(([k, v]) => `  --tm-${k}: ${v};`).join("\n")}\n${p.map((c, i) => `  --tm-color-${i + 1}: ${c};`).join("\n")}\n}\n`;
}

export function download(name, text, type = "text/css") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}
