import { useMemo, useState } from "react";
import AppShell from "../components/AppShell.jsx";
import { requireLogin } from "../lib/auth.js";
import { currentUser } from "../lib/auth.js";
import { getCurrent, addSaved } from "../lib/store.js";
import { toRoles, textOn, exportCss, download } from "../lib/color.js";
import pvCss from "../styles/preview.css?raw";
import { useSiteTheme } from "../components/SiteTheming.jsx";

const FONTS = { Modern: "Inter, system-ui, sans-serif", Classic: "Georgia, 'Times New Roman', serif", Rounded: "'Trebuchet MS', 'Segoe UI', sans-serif", Mono: "ui-monospace, Consolas, monospace" };
const LAYOUTS = ["Landing", "Shop", "Blog"];
const DEVICES = [["", "Desktop"], ["narrow", "Tablet"], ["narrow phone", "Phone"]];

const Nav = () => <header className="pv-nav"><strong>Brand</strong><nav><a>Home</a><a>Services</a><a>About</a><a>Contact</a></nav><span className="pv-btn" style={{ padding: "7px 14px" }}>Sign in</span></header>;
const Foot = () => <footer className="pv-foot"><span>© 2026 Brand. All rights reserved.</span><span>Privacy, Terms, Contact</span></footer>;
const Subscribe = () => <form className="pv-form" onSubmit={(e) => e.preventDefault()}><label>Your name<input placeholder="Jane Doe" /></label><label>Email<input type="email" placeholder="jane@email.com" /></label><button className="pv-btn pri">Subscribe</button></form>;

function Landing() {
  return (<><Nav />
    <section className="pv-hero"><div><h1>Build something people remember</h1><p>This sample page shows how your palette works for headings, text, buttons, cards and forms.</p><div className="pv-btns"><button className="pv-btn">Get started</button><button className="pv-btn alt">Learn more</button></div></div><div className="pv-img" /></section>
    <section className="pv-sec"><h2>Why choose us</h2><div className="pv-grid">{["Fast", "Reliable", "Friendly"].map((t) => <div className="pv-card" key={t}><h3>{t}</h3><p>Short supporting text for this card.</p><a style={{ color: "var(--primary)", fontWeight: 700 }}>Read more</a></div>)}</div></section>
    <Subscribe /><Foot /></>);
}
function Shop() {
  return (<><Nav />
    <section className="pv-sec" style={{ paddingTop: 36 }}><h2>New arrivals</h2><p>Hand-picked items for this season.</p><div className="pv-grid four">{["Desk lamp", "Backpack", "Headphones", "Notebook"].map((t, i) => <div className="pv-card" key={t}><div className="pv-thumb" style={{ filter: `hue-rotate(${i * 25}deg)` }} /><h3>{t}</h3><div className="pv-price">₹{(i + 2) * 450}</div><button className="pv-btn" style={{ width: "100%" }}>Add to cart</button></div>)}</div></section>
    <Subscribe /><Foot /></>);
}
function Blog() {
  return (<><Nav />
    <section className="pv-article"><article><span className="pv-tag">Design</span><h1>How colour shapes the way we feel online</h1><p>Colour is the first thing a visitor notices. A consistent palette builds trust, guides attention to buttons and keeps long pages easy to read.</p><div className="pv-img" style={{ margin: "20px 0", aspectRatio: "16/7" }} /><p>Start with one primary colour, support it with a secondary and an accent, and keep the background calm so the text stays readable.</p></article>
      <aside><div className="pv-card"><h3>About the author</h3><p>Writing about web design and colour.</p><button className="pv-btn">Follow</button></div><div className="pv-card" style={{ marginTop: 14 }}><h3>Popular posts</h3><p>10 colour mistakes to avoid</p><p>Dark mode done right</p></div></aside></section>
    <Subscribe /><Foot /></>);
}

export default function StudioPage() {
  const user = currentUser();
  const ok = useMemo(() => requireLogin(), []);
  const cur = useMemo(getCurrent, []);
  const [pal] = useState(cur.colors);
  const [roles, setRoles] = useState(() => cur.design?.roles || toRoles(cur.colors));
  const [layout, setLayout] = useState(cur.design?.layout || "Landing");
  const [device, setDevice] = useState(0);
  const [font, setFont] = useState(cur.design?.font || "Modern");
  const [dark, setDark] = useState(!!cur.design?.dark);
  const [toast, setToast] = useState("");
  const [mode, setMode] = useState(location.hash === "#site" ? "site" : "layouts");
  const say = (m) => { setToast(m); setTimeout(() => setToast(""), 1600); };

  const r = dark ? { ...roles, background: roles.text, text: roles.background } : roles;
  const vars = { "--primary": r.primary, "--secondary": r.secondary, "--accent": r.accent, "--bg": r.background, "--text": r.text, "--on-primary": textOn(r.primary), "--on-accent": textOn(r.accent), "--font": FONTS[font] };
  const Page = { Landing, Shop, Blog }[layout];
  const site = useSiteTheme({ roles, dark, device, say, pal });

  const exportHtml = () => {
    const decl = Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(";");
    const body = document.getElementById("pv-root").innerHTML;
    download(`thememint-${layout.toLowerCase()}.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ThemeMint ${layout} preview</title><style>body{margin:0}.pv{${decl}}\n${pvCss}</style></head><body><div class="pv">${body}</div></body></html>`, "text/html");
    say("HTML exported");
  };
  const save = () => addSaved({ name: `${cur.style} ${cur.harmony}`, colors: pal, style: cur.style, harmony: cur.harmony, generation_type: "studio", category_id: cur.category_id, rule_id: cur.rule_id, preview_layout: layout, design_config: { roles, font, dark, layout } })
    .then(() => say("Saved to your themes")).catch((e) => say(e.message));

  if (!ok) return null;
  return (
    <AppShell active="studio" fill>
      <div className="st">
        <aside className="st-panel">
          <h1>Palette visualizer</h1>
          <div className="st-seg st-modes" role="tablist"><button role="tab" aria-selected={mode === "layouts"} className={mode === "layouts" ? "on" : ""} onClick={() => setMode("layouts")}>Sample layouts</button><button role="tab" aria-selected={mode === "site"} className={mode === "site" ? "on" : ""} onClick={() => setMode("site")}>My website</button></div>
          <div className="st-pal">{pal.map((c) => <button key={c} style={{ background: c, color: textOn(c) }} onClick={() => navigator.clipboard?.writeText(c).then(() => say(`Copied ${c}`))}>{c.slice(1)}</button>)}</div>
          <a className="st-link" href="generator.html">Change palette in the generator</a>

          {mode === "site" && site.panel}
          {mode === "layouts" && <><h3>Layout</h3>
          <div className="st-seg">{LAYOUTS.map((l) => <button key={l} className={layout === l ? "on" : ""} onClick={() => setLayout(l)}>{l}</button>)}</div></>}
          <h3>Device</h3>
          <div className="st-seg">{DEVICES.map(([, n], i) => <button key={n} className={device === i ? "on" : ""} onClick={() => setDevice(i)}>{n}</button>)}</div>
          <h3>Colour roles</h3>
          {Object.entries(roles).map(([role, val]) => (
            <label key={role} className="st-role"><span>{role}</span>
              <select value={val} onChange={(e) => setRoles({ ...roles, [role]: e.target.value })} style={{ borderLeftColor: val }}>{[...new Set([val, ...pal, "#FFFFFF", "#111827"])].map((c) => <option key={c} value={c}>{c.slice(1)}</option>)}</select></label>
          ))}
          {mode === "layouts" && <label className="st-role"><span>Font</span><select value={font} onChange={(e) => setFont(e.target.value)}>{Object.keys(FONTS).map((f) => <option key={f}>{f}</option>)}</select></label>}
          <label className="st-check"><input type="checkbox" checked={dark} onChange={() => setDark(!dark)} /> Dark mode preview</label>
          <button className="st-reset" onClick={() => setRoles(toRoles(pal))}>Reset roles</button>

          <h3>Save & export</h3>
          <div className="st-actions">
            <button className="primary" onClick={save}>Save theme</button>
            <button onClick={mode === "site" ? site.exportThemed : exportHtml} disabled={mode === "site" && !site.canExport}>{mode === "site" ? "Export themed page" : "Export HTML"}</button>
            <button onClick={() => download("thememint.css", exportCss(pal))}>Export CSS</button>
          </div>
        </aside>

        <section className="st-stage">
          {mode === "site" ? site.stage : (
          <div className="st-frame" style={{ maxWidth: [1200, 760, 390][device] }}>
              <div className="st-chrome"><i /><i /><i /><span>yourwebsite.com</span></div>
              <div className={`pv ${DEVICES[device][0]}`} style={vars} id="pv-root"><Page /></div>
            </div>
          )}
        </section>
      </div>
      {toast && <div className="gen-toast" role="status">{toast}</div>}
    </AppShell>
  );
}
