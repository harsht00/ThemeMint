import { useEffect, useRef, useState } from "react";
import SiteNav, { TOOLS } from "../components/SiteNav.jsx";
import Icon from "../components/Icon.jsx";
import { newPalette, randomRow } from "../lib/palette.js";

const LINES = ["The super fast", "color palettes", "generator!"];
const LIBRARY = [
  { name: "Royal Purple", tags: "Creative, Elegant, Modern", colors: ["#7357E8", "#A78BFA", "#DDD6FE", "#4C1D95", "#1E1B4B"] },
  { name: "Fresh Nature", tags: "Natural, Calm, Fresh", colors: ["#16A085", "#5EEAD4", "#CCFBF1", "#0F766E", "#134E4A"] },
  { name: "Sunset Dreams", tags: "Warm, Vibrant, Bold", colors: ["#F07878", "#FCA5A5", "#FDE2E2", "#BE123C", "#881337"] },
  { name: "Ocean Breeze", tags: "Cool, Clean, Calm", colors: ["#0EA5E9", "#7DD3FC", "#E0F2FE", "#0369A1", "#082F49"] },
  { name: "Golden Hour", tags: "Warm, Bright, Cheerful", colors: ["#F4B942", "#FCD34D", "#FEF3C7", "#B45309", "#78350F"] },
  { name: "Soft Pastel", tags: "Gentle, Light, Friendly", colors: ["#FBCFE8", "#C7D2FE", "#BBF7D0", "#FEF08A", "#FED7AA"] },
];

function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { threshold: 0.12 });
    document.querySelectorAll(".cn-reveal").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function Hero() {
  const [pal, setPal] = useState({ name: "Modern Harmony", colors: ["#00008B", "#1E3A8A", "#64748B", "#94B8B0", "#C8F7C5"] });
  const [letters, setLetters] = useState({});
  const [grid, setGrid] = useState(() => Array.from({ length: 24 }, randomRow));
  const [copied, setCopied] = useState("");
  const last = useRef(0);

  const hover = (key) => {
    const now = performance.now();
    if (now - last.current < 80) return;
    last.current = now;
    const p = newPalette();
    setPal(p);
    setLetters((l) => ({ ...l, [key]: p.colors[Math.floor(Math.random() * 5)] }));
    setGrid((g) => g.map((r) => (Math.random() < 0.18 ? randomRow() : r)));
  };
  const copy = (hex) => navigator.clipboard?.writeText(hex).then(() => { setCopied(hex); setTimeout(() => setCopied(""), 1100); });

  return (
    <section className="cn-hero">
      <div className="cn-hero-grid" aria-hidden="true">
        {grid.map((row, i) => <div key={i}>{row.map((c, j) => <span key={j} style={{ background: c }} />)}</div>)}
      </div>
      <div className="cn-hero-copy">
        <h1>
          {LINES.map((line, li) => (
            <div key={li}>{[...line].map((ch, ci) => ch === " " ? <span key={ci}>&nbsp;</span> :
              <span key={ci} className="cn-letter" style={letters[`${li}-${ci}`] ? { color: letters[`${li}-${ci}`] } : undefined} onMouseEnter={() => hover(`${li}-${ci}`)}>{ch}</span>)}</div>
          ))}
        </h1>
        <p>Create perfect palettes for your websites or get inspired by ready-made colour schemes.</p>
        <div className="cn-cta">
          <a href="generator.html" className="cn-btn big">Start the Generator</a>
          <a href="explore.html" className="cn-btn big ghost">Explore Palettes</a>
        </div>
      </div>
      <div className="cn-hero-card" title="Click a colour to copy">
        {pal.colors.map((c, i) => (
          <button key={i} style={{ background: c }} onClick={() => copy(c)}><span>{copied === c ? "Copied!" : c.slice(1)}</span></button>
        ))}
      </div>
    </section>
  );
}

function Tools() {
  const [active, setActive] = useState(null);
  return (
    <section className="cn-section">
      <h2 className="cn-reveal">Our tools, built for your themes</h2>
      <p className="cn-sub cn-reveal">Click a card to colour it, then jump straight into the tool.</p>
      <div className="cn-tools cn-reveal">
        {TOOLS.map((t, i) => {
          const on = active === i;
          return (
            <div key={t.title} role="button" tabIndex={0} aria-pressed={on} className={`cn-tool ${on ? "on" : ""}`}
              style={on ? { background: t.color } : undefined}
              onClick={() => setActive(on ? null : i)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setActive(on ? null : i))}>
              <div className="cn-tool-icon" style={on ? undefined : { background: t.color }}><Icon name={t.icon} /></div>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
              <a href={t.href} onClick={(e) => e.stopPropagation()}>{t.cta}</a>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Library() {
  const [copied, setCopied] = useState("");
  return (
    <section className="cn-section alt">
      <div className="cn-row cn-reveal"><h2>Popular colour palettes</h2><a href="explore.html">View all palettes</a></div>
      <div className="cn-pop cn-reveal">
        {LIBRARY.map((p) => (
          <div key={p.name} className="cn-pop-card" onClick={() => navigator.clipboard?.writeText(p.colors.join(", ")).then(() => { setCopied(p.name); setTimeout(() => setCopied(""), 1300); })}>
            <div>{p.colors.map((c) => <span key={c} style={{ background: c }} data-hex={c.slice(1)} />)}</div>
            <h3>{p.name}</h3>
            <p>{copied === p.name ? "HEX codes copied" : p.tags}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  useReveal();
  return (
    <>
      <SiteNav />
      <Hero />
      <section className="cn-intro cn-reveal">
        <p>ThemeMint is a fast colour palette generator for website developers. Press the spacebar to generate harmonious palettes, check contrast, preview them on a real layout, then save and export them as CSS or HTML.</p>
      </section>
      <Tools />
      <Library />
      <section className="cn-final cn-reveal">
        <h2>Make something <span>minty!</span></h2>
        <a href="generator.html" className="cn-btn big">Start the Generator</a>
      </section>
      <footer className="cn-footer">
        <div><a href="index.html" className="cn-logo"><Icon name="logo" size={22} /> ThemeMint</a><p>Make every colour combination meaningful.</p></div>
        <div><h4>Tools</h4>{TOOLS.slice(0, 4).map((t) => <a key={t.title} href={t.href}>{t.title}</a>)}</div>
        <div><h4>Account</h4><a href="login.html">Sign in</a><a href="register.html">Sign up</a></div>
        <small>© 2026 ThemeMint. All rights reserved.</small>
      </footer>
    </>
  );
}
