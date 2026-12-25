import { useCallback, useEffect, useRef, useState } from "react";
import AppShell from "../components/AppShell.jsx";
import Icon from "../components/Icon.jsx";
import { currentUser, loginUrl, registerUrl } from "../lib/auth.js";
import { api } from "../lib/api.js";
import { getCurrent, setCurrent, addSaved, listSaved } from "../lib/store.js";
import { HARMONIES, STYLES, generatePalette, hexToRgb, hexToHsl, contrast, wcag, shades, usageHint, suitabilityScore, textOn, exportCss, download } from "../lib/color.js";

export default function GeneratorPage() {
  const user = currentUser();
  const init = useRef(getCurrent()).current;
  const [pal, setPal] = useState(init.colors);
  const [locked, setLocked] = useState([false, false, false, false, false]);
  const [meta, setMeta] = useState({ harmony: init.harmony, style: init.style });
  const [base, setBase] = useState(init.colors[0]);
  const [count, setCount] = useState(0);
  const [cats, setCats] = useState([]), [rules, setRules] = useState([]);
  const [catId, setCatId] = useState(init.category_id || ""), [ruleId, setRuleId] = useState(init.rule_id || "");
  const first = useRef(true);
  useEffect(() => {
    api("/categories").then(setCats).catch(() => {});
    api("/rules").then(setRules).catch(() => {});
    if (user) listSaved().then((l) => setCount(l.length)).catch(() => {});
  }, []);
  const catRules = rules.filter((r) => String(r.category_id) === String(catId));
  const pickRule = (id) => { setRuleId(id); const r = rules.find((x) => String(x.id) === String(id)); if (r) setMeta((m) => ({ ...m, harmony: r.harmony })); };
  const [panel, setPanel] = useState(null);
  const [sel, setSel] = useState(0);
  const [toast, setToast] = useState("");

  const say = (m) => { setToast(m); setTimeout(() => setToast(""), 1500); };
  const copy = (t) => navigator.clipboard?.writeText(t).then(() => say(`Copied ${t}`));
  const regen = useCallback((b = base, m = meta) => setPal((cur) => generatePalette({ base: b, ...m, current: cur, locked })), [base, meta, locked]);

  useEffect(() => { if (first.current) { first.current = false; return; } regen(); }, [meta]);
  useEffect(() => setCurrent(pal, { ...meta, category_id: catId || null, rule_id: ruleId || null }), [pal, meta, catId, ruleId]);
  useEffect(() => {
    const fromHash = () => { const h = location.hash.slice(1); if (["details", "contrast", "export"].includes(h)) setPanel(!currentUser() && h !== "details" ? "signin" : h); };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Escape") setPanel(null);
      if (e.code === "Space" && !panel && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); regen(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, regen]);

  const save = () => {
    if (!user) return setPanel("signin");
    addSaved({ name: `${meta.style} ${meta.harmony}`, colors: pal, style: meta.style, harmony: meta.harmony, generation_type: "generator", category_id: catId ? +catId : null, rule_id: ruleId ? +ruleId : null, suitability_score: score })
      .then(() => { setCount((n) => n + 1); say("Saved to your themes"); }).catch((e) => say(e.message));
  };
  const score = suitabilityScore(pal, meta.style);
  const open = (p) => { setPanel(p); history.replaceState(null, "", "#" + p); };
  const close = () => { setPanel(null); history.replaceState(null, "", location.pathname); };

  const hex = pal[sel], rgb = hexToRgb(hex), hsl = hexToHsl(hex);

  return (
    <AppShell active="generator" fill>
    <div className="gen">
            <div className="gen-bar">
        <span className="gen-hint">Press the <kbd>spacebar</kbd> to generate color palettes!</span>
        <div className="gen-controls">
          <select value={catId} onChange={(e) => { setCatId(e.target.value); setRuleId(""); }} aria-label="Website category"><option value="">Any website</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          {catId && <select value={ruleId} onChange={(e) => pickRule(e.target.value)} aria-label="Theme rule"><option value="">Rule...</option>{catRules.map((r) => <option key={r.id} value={r.id} title={r.description}>{r.name}</option>)}</select>}
          <select value={meta.style} onChange={(e) => setMeta({ ...meta, style: e.target.value })} aria-label="Style">{STYLES.map((s) => <option key={s}>{s}</option>)}</select>
          <select value={meta.harmony} onChange={(e) => setMeta({ ...meta, harmony: e.target.value })} aria-label="Harmony">{HARMONIES.map((h) => <option key={h}>{h}</option>)}</select>
          <label className="gen-base">Base <input type="color" value={base} onChange={(e) => { const v = e.target.value.toUpperCase(); setBase(v); regen(v); }} /></label>
          <span className="gen-score" title="Theme Suitability Score">Score <b style={{ color: score >= 75 ? "#16A085" : score >= 50 ? "#D69E2E" : "#E53E3E" }}>{score}</b></span>
          <button className={user ? "" : "locked"} onClick={() => (user ? open("contrast") : setPanel("signin"))}>Contrast</button>
          {user && <a className="gen-btn" href="saved.html">Saved ({count})</a>}
          <a className={user ? "gen-btn" : "gen-btn locked"} href={user ? "studio.html" : loginUrl().replace(/next=[^&#]*/, "next=studio.html")}>Preview</a>
          <button className={user ? "" : "locked"} onClick={() => (user ? open("export") : setPanel("signin"))}>Export</button>
          <button className="primary" onClick={save}>Save</button>
        </div>
      </div>

      <div className="gen-cols">
        {pal.map((c, i) => {
          const fg = textOn(c), r = contrast(c, fg);
          return (
            <div key={i} className="gen-col" style={{ background: c, color: fg }} onClick={() => { setSel(i); open("details"); }}>
              <div className="gen-tools" onClick={(e) => e.stopPropagation()}>
                <button title="Copy HEX" onClick={() => copy(c)}><Icon name="copy" /></button>
                <button title={locked[i] ? "Unlock" : "Lock"} className={locked[i] ? "on" : ""} onClick={() => setLocked(locked.map((l, j) => (j === i ? !l : l)))}><Icon name={locked[i] ? "lock" : "unlock"} /></button>
                <button title="View shades & details" onClick={() => { setSel(i); open("details"); }}><Icon name="details" /></button>
              </div>
              <div className="gen-hex"><strong>{c.slice(1)}</strong><small>{usageHint(c)}</small><span className="gen-badge">Aa {r.toFixed(1)}, {wcag(r)}</span></div>
            </div>
          );
        })}
      </div>

      {panel && (
        <div className="gen-overlay" onClick={close}>
          <aside className="gen-modal" onClick={(e) => e.stopPropagation()} role="dialog">
            <button className="gen-x" onClick={close} aria-label="Close">×</button>

            {panel === "details" && (<>
              <h2>Color details</h2>
              <div className="gen-chip" style={{ background: hex, color: textOn(hex) }}>#{hex.slice(1)}</div>
              <dl className="gen-dl"><dt>HEX</dt><dd>{hex}</dd><dt>RGB</dt><dd>{rgb.r}, {rgb.g}, {rgb.b}</dd><dt>HSL</dt><dd>{hsl.h}°, {hsl.s}%, {hsl.l}%</dd><dt>Use</dt><dd>{usageHint(hex)}</dd></dl>
              <h3>Shades</h3>
              <div className="gen-shades">{shades(hex).map((s) => <button key={s} style={{ background: s, color: textOn(s) }} onClick={() => copy(s)}>{s.slice(1)}</button>)}</div>
              <h3>Accessibility</h3>
              {[["On white", "#FFFFFF"], ["On black", "#000000"]].map(([l, bg]) => { const r = contrast(hex, bg); return <div key={l} className="gen-row" style={{ background: bg, color: hex }}><span>{l}</span><b>{r.toFixed(2)}, {wcag(r)}</b></div>; })}
              <div className="gen-tabs">{pal.map((c, i) => <button key={i} style={{ background: c }} className={sel === i ? "on" : ""} onClick={() => setSel(i)} aria-label={`Colour ${i + 1}`} />)}</div>
            </>)}

            {panel === "contrast" && (<>
              <h2>Contrast checker</h2>
              <p className="gen-note">Text colour (rows) on background colour (columns). Aim for AA (4.5) or better for body text.</p>
              <div className="gen-matrix" style={{ gridTemplateColumns: `repeat(${pal.length + 1}, 1fr)` }}>
                <span />{pal.map((c, i) => <i key={i} style={{ background: c }} />)}
                {pal.map((fg, i) => [<i key={`h${i}`} style={{ background: fg }} />, ...pal.map((bg, j) => { const r = contrast(fg, bg); return <div key={`${i}-${j}`} style={{ background: bg, color: fg }} className={i === j ? "same" : ""}>{i === j ? "-" : <><b>{r.toFixed(1)}</b><small>{wcag(r)}</small></>}</div>; })])}
              </div>
            </>)}

            {panel === "signin" && (<>
              <h2>Sign in to unlock this</h2>
              <p className="gen-note">Guests can generate palettes and look at colour details. A free account lets you save themes, export them, check contrast and use the Studio.</p>
              <div className="gen-actions"><a className="cn-btn" href={loginUrl()}>Sign in</a><a className="cn-btn ghost" href={registerUrl()}>Create account</a></div>
            </>)}

            {panel === "export" && (<>
              <h2>Export palette</h2>
              <pre className="gen-code">{exportCss(pal)}</pre>
              <div className="gen-actions">
                <button onClick={() => copy(exportCss(pal))}>Copy CSS</button>
                <button onClick={() => copy(pal.join(", "))}>Copy HEX list</button>
                <button onClick={() => download("thememint.css", exportCss(pal))}>Download CSS</button>
                <button className="primary" onClick={() => download("thememint-palette.html", `<!doctype html><html><head><meta charset="utf-8"><title>ThemeMint palette</title><style>${exportCss(pal)}body{margin:0;display:flex;height:100vh;font-family:sans-serif}div{flex:1;display:flex;align-items:flex-end;padding:16px;font-weight:700}</style></head><body>${pal.map((c) => `<div style="background:${c};color:${textOn(c)}">${c}</div>`).join("")}</body></html>`, "text/html")}>Download HTML</button>
              </div>
              <a className="gen-link" href="studio.html">Preview on a website in the Studio</a>
            </>)}
          </aside>
        </div>
      )}
      {toast && <div className="gen-toast" role="status">{toast}</div>}
    </div>
    </AppShell>
  );
}
