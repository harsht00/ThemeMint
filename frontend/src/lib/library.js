import { hslToHex, hexToHsl, contrast, STYLE } from "./color.js";
import { hexToLab, deltaE } from "./convert.js";
import { CURATED } from "./curated.js";

const STYLE_NAMES = Object.keys(STYLE);
const HARMONY_SET = {
  Analogous: { off: [0, 28, -28], tag: "Flow" },
  Complementary: { off: [0, 180, 24], tag: "Contrast" },
  Triadic: { off: [0, 120, 240], tag: "Trio" },
  "Split Complementary": { off: [0, 150, 210], tag: "Split" },
  Tetradic: { off: [0, 90, 180], tag: "Quad" },
  Monochromatic: { off: [0, 6, -6], tag: "Tones" },
};
export const HARMONY_NAMES = Object.keys(HARMONY_SET);
export const COLOR_TAGS = ["Red", "Orange", "Yellow", "Green", "Teal", "Blue", "Purple", "Pink", "Brown", "Gray"];
export const STYLE_TAGS = ["Modern", "Pastel", "Vintage", "Minimal", "Vibrant", "Professional", "Dark", "Light", "Warm", "Cool", "Neutral", "Muted"];
export const TOPIC_TAGS = ["Nature", "Forest", "Spring", "Summer", "Autumn", "Winter", "Sunset", "Ocean", "Sky", "Beach", "Space", "Night", "Candy", "Baby", "Wedding", "Valentine", "Food", "Coffee", "Retro", "Business", "Corporate", "Tech", "Web design", "Party", "Fantasy"];

const NOUNS = [
  ["Rose", "Ruby", "Cherry", "Coral", "Poppy", "Brick", "Cranberry", "Ember"], ["Amber", "Apricot", "Tangerine", "Sunset", "Copper", "Marigold", "Clay", "Spice"],
  ["Honey", "Lemon", "Sunbeam", "Butter", "Saffron", "Citrine", "Gold", "Daffodil"], ["Meadow", "Fern", "Lime", "Pistachio", "Moss", "Sprout", "Clover", "Olive"],
  ["Forest", "Jade", "Emerald", "Mint", "Sage", "Garden", "Ivy", "Pine"], ["Lagoon", "Seafoam", "Eucalyptus", "Reef", "Spruce", "Tide", "Aqua", "Glacier"],
  ["Ocean", "Cyan", "Splash", "Breeze", "Azure", "Lake", "Frost", "Wave"], ["Sky", "Denim", "Cobalt", "Harbor", "Marine", "Skyline", "Horizon", "Steel"],
  ["Midnight", "Twilight", "Iris", "Dusk", "Sapphire", "Nebula", "Galaxy", "Ink"], ["Lavender", "Violet", "Amethyst", "Orchid", "Plum", "Mystic", "Lilac", "Aura"],
  ["Fuchsia", "Berry", "Bloom", "Candy", "Peony", "Magenta", "Blush", "Dahlia"], ["Rosewater", "Flamingo", "Petal", "Sorbet", "Cotton", "Taffy", "Carnation", "Peach"],
];
const ADJ = {
  Modern: ["Modern", "Sleek", "Bold", "Fresh", "Crisp", "Urban", "Bright", "Smart", "Clean", "Sharp"],
  Nature: ["Wild", "Earthy", "Organic", "Natural", "Misty", "Woodland", "Mossy", "Calm", "Rustic", "Leafy"],
  Pastel: ["Soft", "Gentle", "Dreamy", "Sweet", "Airy", "Cloudy", "Tender", "Silky", "Milky", "Sugar"],
  Vintage: ["Retro", "Classic", "Antique", "Faded", "Heritage", "Old", "Dusty", "Nostalgic", "Timeworn", "Vintage"],
  Vibrant: ["Vivid", "Electric", "Lively", "Punchy", "Radiant", "Fiery", "Dazzling", "Juicy", "Zesty", "Glowing"],
  Professional: ["Executive", "Trusted", "Formal", "Refined", "Steady", "Elegant", "Prime", "Poised", "Solid", "Corporate"],
  Minimal: ["Quiet", "Plain", "Muted", "Simple", "Neutral", "Subtle", "Pure", "Calm", "Light", "Still"],
};

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const paletteId = (colors) => colors.map((c) => c.slice(1).toLowerCase()).join("-");

function hueFamily({ h, s, l }) {
  if (s < 12 || l < 10 || l > 94) return l < 22 ? "Black" : l > 88 ? "White" : "Gray";
  if (h >= 15 && h < 50 && l < 42 && s < 75) return "Brown";
  if (h < 15 || h >= 345) return "Red";
  if (h < 45) return "Orange"; if (h < 70) return "Yellow"; if (h < 165) return "Green";
  if (h < 200) return "Teal"; if (h < 255) return "Blue"; if (h < 290) return "Purple"; return "Pink";
}
const HUE_TOPICS = { Red: ["Valentine", "Sunset"], Orange: ["Autumn", "Sunset", "Food"], Yellow: ["Summer"], Green: ["Nature", "Forest", "Spring"], Teal: ["Ocean", "Beach"], Blue: ["Sky", "Ocean", "Winter", "Tech"], Purple: ["Space", "Fantasy"], Pink: ["Candy", "Baby", "Wedding"], Brown: ["Coffee", "Autumn"], Gray: ["Business"], Black: ["Night"], White: ["Winter"] };

function tag(colors, style) {
  const hsl = colors.map(hexToHsl), fam = hsl.map(hueFamily);
  const chroma = hsl.filter((x) => x.s >= 18 && x.l > 10 && x.l < 94);
  const count = {}; fam.forEach((f) => (count[f] = (count[f] || 0) + 1));
  const cols = [...new Set(fam)].filter((f) => COLOR_TAGS.includes(f));
  const dominant = (chroma.length ? Object.entries(count).filter(([f]) => COLOR_TAGS.includes(f)).sort((a, b) => b[1] - a[1])[0]?.[0] : "Gray") || "Gray";
  const avgL = hsl.reduce((n, x) => n + x.l, 0) / 5;
  const avgS = chroma.length ? chroma.reduce((n, x) => n + x.s, 0) / chroma.length : 0;
  const warm = chroma.filter((x) => x.h < 70 || x.h >= 345).length, cool = chroma.filter((x) => x.h >= 90 && x.h < 290).length;
  const styles = new Set(["Modern", "Vintage", "Minimal", "Professional", "Pastel", "Vibrant"].includes(style) ? [style] : []);
  if (hsl.filter((x) => x.l < 25).length >= 2 && avgL < 50) styles.add("Dark"); if (avgL > 66) styles.add("Light");
  if (chroma.length && avgS < 40) styles.add("Muted"); if (avgS >= 72) styles.add("Vibrant");
  if (chroma.filter((x) => x.l >= 74).length >= 2) styles.add("Pastel");
  if (hsl.every((x) => x.s < 25)) styles.add("Neutral");
  if (warm >= 2 && warm > cool) styles.add("Warm"); if (cool >= 2 && cool > warm) styles.add("Cool");
  const topics = new Set([...(HUE_TOPICS[dominant] || []), ...(style === "Nature" ? ["Nature"] : []), ...(style === "Professional" ? ["Business", "Corporate"] : []), ...(style === "Vintage" ? ["Retro"] : []), ...(style === "Vibrant" ? ["Party"] : []), ...(style === "Modern" ? ["Web design"] : []), ...(styles.has("Pastel") ? ["Baby", "Spring"] : []), ...(styles.has("Dark") ? ["Night"] : [])]);
  return { colors: cols.length ? cols : ["Gray"], styles: [...styles], topics: [...topics].filter((t) => TOPIC_TAGS.includes(t)).slice(0, 4) };
}

function quality(colors) {
  const labs = colors.map(hexToLab);
  let minD = 1e9; for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) minD = Math.min(minD, deltaE(labs[a], labs[b]));
  const Ls = labs.map((l) => l[0]), range = Math.max(...Ls) - Math.min(...Ls);
  const text = Math.min(...colors.map((c) => c)) && contrast(colors[Ls.indexOf(Math.min(...Ls))], colors[Ls.indexOf(Math.max(...Ls))]);
  const chroma = Math.max(...labs.map((l) => Math.hypot(l[1], l[2])));
  return { labs, minD, range, text, q: Math.min(minD / 30, 1) * 0.35 + Math.min(range / 75, 1) * 0.25 + Math.min(text / 12, 1) * 0.2 + Math.min(chroma / 60, 1) * 0.2 };
}

function make(i) {
  const r = rng(i * 2654435761 + 12345);
  const style = STYLE_NAMES[i % STYLE_NAMES.length];
  const harmony = HARMONY_NAMES[Math.floor(i / STYLE_NAMES.length) % HARMONY_NAMES.length];
  const { s, l } = STYLE[style], { off, tag: ht } = HARMONY_SET[harmony];
  const hue = r() * 360, mono = harmony === "Monochromatic";
  const sat = () => s[0] + r() * (s[1] - s[0]), light = () => l[0] + r() * (l[1] - l[0]);
  const darkTheme = style !== "Pastel" && r() < 0.2;
  const lift = (v) => (darkTheme ? clamp(v + 22, 52, 78) : v);
  const L0 = lift(light());
  const colors = [
    hslToHex(hue + off[0], sat(), L0),
    hslToHex(hue + off[1] + (r() * 10 - 5), sat(), mono ? clamp(L0 + 18, 10, 92) : lift(light())),
    hslToHex(hue + off[2] + (r() * 10 - 5), clamp(sat() + 8, 0, 100), mono ? clamp(L0 - 16, 8, 90) : lift(light())),
    darkTheme ? hslToHex(hue + off[0], 18 + r() * 14, 17 + r() * 8) : hslToHex(hue + off[0], style === "Minimal" ? 6 : 14 + r() * 20, style === "Pastel" ? 96 : 93 + r() * 4),
    hslToHex(hue + off[0] + 8, 22 + r() * 22, darkTheme ? 7 + r() * 5 : 11 + r() * 9),
  ];
  const q = quality(colors);
  const ch = q.labs.map((l) => Math.hypot(l[1], l[2]));
  if (q.minD < 15 || q.range < 45 || q.text < 6 || Math.max(...ch) > 92 || ch.filter((c) => c > 70).length >= 2) return null;
  const order = [0, 1, 2, 3, 4].sort((a, b) => q.labs[a][0] - q.labs[b][0]);
  const sorted = order.map((k) => colors[k]);
  const band = Math.floor((hexToHsl(colors[0]).h % 360) / 30);
  return { name: `${ADJ[style][Math.floor(r() * 10)]} ${NOUNS[band][Math.floor(r() * 8)]} ${ht}`, colors: sorted, style, harmony, q: q.q, labs: order.map((k) => q.labs[k]) };
}

function finish(p, id) {
  const qq = p.labs ? p : { ...p, ...(() => { const x = quality(p.colors); return { q: x.q, labs: x.labs }; })() };
  return { ...qq, id: paletteId(p.colors), idx: id, tags: tag(p.colors, p.style), key: "" };
}

let LIB;
export function getLibrary(count = 12000) {
  if (LIB) return LIB;
  const seen = new Set(), names = new Map(), out = [];
  const add = (p) => {
    const id = paletteId(p.colors);
    if (seen.has(id)) return;
    seen.add(id);
    const n = (names.get(p.name) || 0) + 1; names.set(p.name, n);
    out.push(finish(n > 1 ? { ...p, name: `${p.name} ${n}` } : p, out.length));
  };
  CURATED.forEach((p) => add({ ...p, q: 1 }));
  for (let i = 0; out.length < CURATED.length + count; i++) { const p = make(i); if (p) add(p); }
  LIB = out.map((p) => ({ ...p, key: [p.name, p.style, p.harmony, ...p.colors.map((c) => c.slice(1)), ...p.tags.colors, ...p.tags.styles, ...p.tags.topics].join(" ").toLowerCase() }));
  return LIB;
}

export const byId = (id) => getLibrary().find((p) => p.id === id);
export function paletteFromId(id) {
  const hit = byId(id);
  if (hit) return hit;
  const parts = (id || "").split("-");
  if (parts.length >= 2 && parts.every((x) => /^[0-9a-f]{6}$/i.test(x))) return finish({ name: "Custom palette", colors: parts.map((x) => "#" + x.toUpperCase()), style: "Modern", harmony: "Analogous" }, -1);
  return null;
}
export function similarTo(p, n = 24) {
  const base = p.labs;
  return getLibrary().filter((x) => x.id !== p.id).map((x) => [x, x.labs.reduce((d, l, i) => d + deltaE(l, base[i]), 0)]).sort((a, b) => a[1] - b[1]).slice(0, n).map((x) => x[0]);
}
