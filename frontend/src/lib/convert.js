import { hexToRgb, hexToHsl } from "./color.js";

export const rgbStr = (h) => { const { r, g, b } = hexToRgb(h); return `${r}, ${g}, ${b}`; };
export const hslStr = (h) => { const x = hexToHsl(h); return `${x.h}, ${x.s}%, ${x.l}%`; };
export function hexToHsb(h) {
  let { r, g, b } = hexToRgb(h); r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let hh = 0;
  if (d) { hh = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; hh = (hh * 60 + 360) % 360; }
  return { h: Math.round(hh), s: Math.round(max ? (d / max) * 100 : 0), b: Math.round(max * 100) };
}
export const hsbStr = (h) => { const x = hexToHsb(h); return `${x.h}, ${x.s}%, ${x.b}%`; };
export function cmykStr(h) {
  const { r, g, b } = hexToRgb(h), k = 1 - Math.max(r, g, b) / 255;
  if (k === 1) return "0, 0, 0, 100";
  const f = (v) => Math.round(((1 - v / 255 - k) / (1 - k)) * 100);
  return `${f(r)}, ${f(g)}, ${f(b)}, ${Math.round(k * 100)}`;
}
export function hexToLab(h) {
  const { r, g, b } = hexToRgb(h);
  const lin = [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const x = (0.4124 * lin[0] + 0.3576 * lin[1] + 0.1805 * lin[2]) / 0.95047;
  const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  const z = (0.0193 * lin[0] + 0.1192 * lin[1] + 0.9505 * lin[2]) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
export const labStr = (h) => hexToLab(h).map(Math.round).join(", ");
export const deltaE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const NAMES = [["Black", "000000"], ["Jet Black", "0B0B0F"], ["Charcoal", "36454F"], ["Gunmetal", "2A3439"], ["Dim Gray", "696969"], ["Slate Gray", "708090"], ["Gray", "808080"], ["Silver", "C0C0C0"], ["Platinum", "E5E4E2"], ["Seashell", "FFF5EE"], ["White", "FFFFFF"], ["Ivory", "FFFFF0"], ["Cream", "FFFDD0"], ["Beige", "F5F5DC"], ["Wheat", "F5DEB3"], ["Tan", "D2B48C"], ["Khaki", "C3B091"], ["Coffee", "6F4E37"], ["Chocolate", "3D1C02"], ["Brown", "8B4513"], ["Sienna", "A0522D"], ["Copper", "B87333"], ["Rust", "B7410E"], ["Terracotta", "E2725B"], ["Burnt Orange", "CC5500"], ["Orange", "FFA500"], ["Tangerine", "F28500"], ["Apricot", "FBCEB1"], ["Peach", "FFDAB9"], ["Amber", "FFBF00"], ["Mustard", "E1AD01"], ["Gold", "FFD700"], ["Yellow", "FFEB3B"], ["Lemon", "FFF44F"], ["Lime", "BFFF00"], ["Chartreuse", "7FFF00"], ["Olive", "808000"], ["Moss Green", "8A9A5B"], ["Sage Green", "9CAF88"], ["Fern Green", "4F7942"], ["Green", "2E8B57"], ["Forest Green", "228B22"], ["Hunter Green", "355E3B"], ["Emerald", "50C878"], ["Mint", "98FF98"], ["Jade", "00A86B"], ["Teal", "008080"], ["Dark Cyan", "00838F"], ["Turquoise", "40E0D0"], ["Aqua", "00FFFF"], ["Sky Blue", "87CEEB"], ["Baby Blue", "BFE3F5"], ["Cerulean", "007BA7"], ["Azure", "0080FF"], ["Cobalt", "0047AB"], ["Royal Blue", "4169E1"], ["Blue", "0000FF"], ["Navy", "000080"], ["Midnight Blue", "191970"], ["Indigo", "4B0082"], ["Periwinkle", "CCCCFF"], ["Lavender", "B57EDC"], ["Lilac", "C8A2C8"], ["Violet", "8F00FF"], ["Purple", "800080"], ["Plum", "8E4585"], ["Orchid", "DA70D6"], ["Magenta", "FF00FF"], ["Fuchsia", "FF1493"], ["Hot Pink", "FF69B4"], ["Pink", "FFC0CB"], ["Blush", "DE5D83"], ["Rose", "FF007F"], ["Raspberry", "E30B5C"], ["Crimson", "DC143C"], ["Red", "FF0000"], ["Scarlet", "FF2400"], ["Coral", "FF7F50"], ["Salmon", "FA8072"], ["Burgundy", "800020"], ["Maroon", "800000"], ["Wine", "722F37"]];
let LABS;
export function colorName(hex) {
  LABS ||= NAMES.map(([n, h]) => [n, hexToLab("#" + h)]);
  const t = hexToLab(hex);
  let best = LABS[0], d = 1e9;
  for (const e of LABS) { const x = deltaE(t, e[1]); if (x < d) { d = x; best = e; } }
  return best[0];
}
