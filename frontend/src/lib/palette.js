const hsl = (h, s, l) => {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return "#" + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
};
const rnd = (a, b) => a + Math.random() * (b - a);
const RULES = {
  Analogous: [0, 25, -25, 50, -50],
  Complementary: [0, 180, 20, 200, -20],
  Triadic: [0, 120, 240, 40, 160],
  "Split Complementary": [0, 150, 210, 30, 180],
  Tetradic: [0, 90, 180, 270, 45],
};
export const RULE_NAMES = Object.keys(RULES);

export function newPalette() {
  const name = RULE_NAMES[Math.floor(Math.random() * RULE_NAMES.length)];
  const base = rnd(0, 360);
  const colors = RULES[name].map((o) => hsl(base + o + rnd(-8, 8), rnd(45, 85), rnd(35, 72)));
  return { name: `${name} Harmony`, colors };
}

export const randomRow = () => Array.from({ length: 5 }, () => hsl(rnd(0, 360), rnd(45, 90), rnd(40, 80)));
