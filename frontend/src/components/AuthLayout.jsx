import { useEffect, useMemo, useRef, useState } from "react";
import { newPalette } from "../lib/palette.js";
import { hslToHex, textOn } from "../lib/color.js";

function seedPalette(seed) {
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rules = [[0, 30, -30, 60, 180], [0, 120, 240, 60, 180], [0, 150, 210, 30, 330], [0, 180, 20, 200, 340]];
  const rule = rules[(h >>> 3) % 4];
  return rule.map((o, i) => hslToHex((h % 360) + o, 55 + ((h >>> (i + 2)) % 30), i === 3 ? 90 : i === 4 ? 20 : 48 + ((h >>> (i + 4)) % 14)));
}

export function Field({ label, type = "text", value, onChange, auto, children }) {
  return (
    <label className="au-field">
      <input type={type} value={value} onChange={onChange} placeholder=" " autoComplete={auto} />
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function AuthLayout({ seed = "", children }) {
  const [idle, setIdle] = useState(() => newPalette().colors);
  const stage = useRef(null);
  const pal = useMemo(() => (seed.length > 2 ? seedPalette(seed) : idle), [seed, idle]);
  const [c0, c1, c2, c3, c4] = pal;

  useEffect(() => {
    const t = setInterval(() => setIdle(newPalette().colors), 3200);
    return () => clearInterval(t);
  }, []);

  const move = (e) => {
    const r = stage.current.getBoundingClientRect();
    stage.current.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    stage.current.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  return (
    <div className="au" style={{ "--p0": c0, "--p1": c1, "--p2": c2, "--p3": c3, "--p4": c4, "--on0": textOn(c0) }}>
      <section className="au-stage" ref={stage} onMouseMove={move}>
        <i className="blob b1" /><i className="blob b2" /><i className="blob b3" />
        <a href="index.html" className="au-logo">ThemeMint</a>
        <div className="au-preview">
          <div className="au-bar"><span /><span /><span /><b style={{ background: c0 }} /><b style={{ background: c1 }} /></div>
          <div className="au-site" style={{ background: c3, color: c4 }}>
            <div className="au-nav" style={{ background: c0, color: textOn(c0) }}><strong>Brand</strong><span>Home, Work, About</span></div>
            <h3 style={{ color: c0 }}>Your colours, saved.</h3>
            <p>Keep your palettes, themes and likes in one place.</p>
            <div className="au-actions">
              <button type="button" style={{ background: c2, color: textOn(c2) }}>Get started</button>
              <button type="button" style={{ border: `2px solid ${c1}`, color: c4 }}>Learn more</button>
            </div>
            <div className="au-cards">{[c1, c2, c0].map((c, i) => <div key={i} style={{ borderColor: c + "66" }}><em style={{ background: c }} /></div>)}</div>
          </div>
        </div>
        <div className="au-swatches">{pal.map((c, i) => <span key={i} style={{ background: c, color: textOn(c) }}>{c.slice(1)}</span>)}</div>
        <p className="au-tag">Colours that match your mood.</p>
      </section>
      <section className="au-side"><div className="au-form">{children}</div></section>
    </div>
  );
}
