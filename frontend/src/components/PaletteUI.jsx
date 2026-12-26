import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon.jsx";
import { currentUser, loginUrl, registerUrl } from "../lib/auth.js";
import { addSaved, openIn } from "../lib/store.js";
import { likeCount, isLiked, toggleLike, fmtCount } from "../lib/likes.js";
import { textOn, contrast, wcag, hexToHsl, hslToHex, download } from "../lib/color.js";
import { rgbStr, hslStr, hsbStr, cmykStr, labStr, colorName } from "../lib/convert.js";

const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const FORMATS = ["HEX", "RGB", "HSL", "CSS", "SCSS", "JSON", "Tailwind", "SVG", "URL"];
export function textFor(p, fmt) {
  const c = p.colors;
  switch (fmt) {
    case "HEX": return c.join(", ");
    case "RGB": return c.map((x) => `rgb(${rgbStr(x)})`).join("\n");
    case "HSL": return c.map((x) => `hsl(${hslStr(x)})`).join("\n");
    case "CSS": return `:root {\n${c.map((x, i) => `  --color-${i + 1}: ${x};`).join("\n")}\n}`;
    case "SCSS": return c.map((x, i) => `$color-${i + 1}: ${x};`).join("\n");
    case "JSON": return JSON.stringify({ name: p.name, colors: c }, null, 2);
    case "Tailwind": return `// tailwind.config.js\ncolors: {\n${c.map((x, i) => `  '${slug(colorName(x))}-${i + 1}': '${x}',`).join("\n")}\n}`;
    case "SVG": return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${c.length * 100} 140">\n${c.map((x, i) => `  <rect x="${i * 100}" width="100" height="140" fill="${x}"/>`).join("\n")}\n</svg>`;
    case "URL": return `${location.origin}/palette.html?id=${p.id}`;
    default: return c.join(", ");
  }
}
function downloadPng(p) {
  const cv = Object.assign(document.createElement("canvas"), { width: 1000, height: 560 }), g = cv.getContext("2d");
  p.colors.forEach((c, i) => { g.fillStyle = c; g.fillRect((i * 1000) / 5, 0, 200, 560); g.fillStyle = textOn(c); g.font = "700 22px Inter, sans-serif"; g.textAlign = "center"; g.fillText(c.slice(1), i * 200 + 100, 520); });
  cv.toBlob((b) => { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: `${slug(p.name)}.png` }); a.click(); });
}

function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return createPortal(
    <div className="pm-overlay" onMouseDown={onClose}>
      <div className={`pm-box ${wide ? "wide" : ""}`} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <header><h2>{title}</h2><button onClick={onClose} aria-label="Close">×</button></header>
        {children}
      </div>
    </div>, document.body);
}

function QuickView({ p, onClose, copy }) {
  const [i, setI] = useState(0);
  const c = p.colors[i], fg = textOn(c), hsl = hexToHsl(c);
  const rows = [["HEX", c], ["RGB", rgbStr(c)], ["HSL", hslStr(c)], ["HSB", hsbStr(c)], ["CMYK", cmykStr(c)], ["LAB", labStr(c)], ["NAME", "~ " + colorName(c)]];
  const harm = [["Complementary", [180]], ["Analogous", [-30, 30]], ["Triadic", [120, 240]], ["Tetradic", [90, 180, 270]]];
  return (
    <Modal title={p.name} onClose={onClose}>
      <div className="qv-color" style={{ background: c, color: fg }}>
        {rows.map(([k, v]) => <button key={k} onClick={() => copy(k === "HEX" ? v : v.replace("~ ", ""))}><small>{k}</small><b>{v}</b></button>)}
        <h4>Accessibility</h4>
        <div className="qv-acc">{[["On white", "#FFFFFF"], ["On black", "#000000"]].map(([l, bg]) => { const r = contrast(c, bg); return <span key={l} style={{ background: bg, color: c }}>{l}, {r.toFixed(2)}, {wcag(r)}</span>; })}</div>
        <h4>Harmonies</h4>
        {harm.map(([n, offs]) => <div className="qv-harm" key={n}><small>{n}</small><span>{[c, ...offs.map((o) => hslToHex(hsl.h + o, hsl.s, hsl.l))].map((x, k) => <i key={k} style={{ background: x }} title={x} onClick={() => copy(x)} />)}</span></div>)}
      </div>
      <div className="qv-strip">{p.colors.map((x, k) => <button key={k} style={{ background: x, color: textOn(x) }} onClick={() => setI(k)} aria-label={x}>{k === i && <i />}</button>)}</div>
    </Modal>
  );
}

function ExportModal({ p, onClose, copy }) {
  const [fmt, setFmt] = useState("CSS");
  const txt = textFor(p, fmt);
  const ext = { CSS: "css", SCSS: "scss", JSON: "json", SVG: "svg", Tailwind: "js", HEX: "txt", RGB: "txt", HSL: "txt", URL: "txt" }[fmt];
  return (
    <Modal title="Export palette" onClose={onClose}>
      <div className="ex-body">
        <div className="ex-fmts">{FORMATS.concat("PNG").map((f) => <button key={f} className={fmt === f ? "on" : ""} onClick={() => setFmt(f)}>{f === "URL" ? "Link" : f}</button>)}</div>
        {fmt === "PNG" ? <div className="ex-png">{p.colors.map((c) => <i key={c} style={{ background: c }} />)}</div> : <pre className="gen-code">{txt}</pre>}
        <div className="gen-actions">
          {fmt !== "PNG" && <button onClick={() => copy(txt)}>Copy</button>}
          <button className="primary" onClick={() => (fmt === "PNG" ? downloadPng(p) : download(`${slug(p.name)}.${ext}`, txt, "text/plain"))}>{fmt === "PNG" ? "Download image" : "Download file"}</button>
        </div>
      </div>
    </Modal>
  );
}

function InfoModal({ p, onClose, onTag }) {
  return (
    <Modal title="Palette details" onClose={onClose}>
      <div className="ex-body">
        <h3 className="in-name">{p.name}</h3>
        <div className="in-strip">{p.colors.map((c) => <i key={c} style={{ background: c }} />)}</div>
        <dl className="gen-dl wide"><dt>Style</dt><dd>{p.style}</dd><dt>Harmony</dt><dd>{p.harmony}</dd><dt>Likes</dt><dd>{likeCount(p.id)}</dd>
          <dt>Keywords</dt><dd>{[...new Set(p.colors.map(colorName))].join(", ")}</dd></dl>
        <h4>Tags</h4>
        <div className="in-tags">{[...p.tags.colors, ...p.tags.styles, ...p.tags.topics].map((t) => <button key={t} onClick={() => onTag(t)}>{t}</button>)}</div>
        <h4>Accessibility</h4>
        <table className="in-table"><tbody>{p.colors.map((c) => { const w = contrast(c, "#FFFFFF"), b = contrast(c, "#000000"); return <tr key={c}><td><i style={{ background: c }} />{c.slice(1)}</td><td>White {w.toFixed(1)}, {wcag(w)}</td><td>Black {b.toFixed(1)}, {wcag(b)}</td></tr>; })}</tbody></table>
      </div>
    </Modal>
  );
}

function Fullscreen({ p, onClose, copy }) {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return createPortal(
    <div className="fs-view">{p.colors.map((c) => <button key={c} style={{ background: c, color: textOn(c) }} onClick={() => copy(c)}><b>{c.slice(1)}</b><small>{colorName(c)}</small></button>)}<span onClick={onClose}>Press Esc or click here to close</span></div>, document.body);
}

function SaveModal({ p, onClose, onSave }) {
  const [name, setName] = useState(p.name);
  return (
    <Modal title="Save palette" onClose={onClose}>
      <div className="ex-body"><div className="in-strip">{p.colors.map((c) => <i key={c} style={{ background: c }} />)}</div>
        <label className="sv-label">Name<input className="ex-search" style={{ maxWidth: "none" }} value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
        <div className="gen-actions"><button onClick={onClose}>Cancel</button><button className="primary" onClick={() => onSave(name.trim() || p.name)}>Save</button></div></div>
    </Modal>
  );
}

function Menu({ anchor, p, onClose, run }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ top: -999, left: -999 });
  const [sub, setSub] = useState(null);
  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect(), h = ref.current.offsetHeight, w = ref.current.offsetWidth;
    setPos({ top: r.bottom + h + 12 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6, left: Math.min(Math.max(8, r.right - w), innerWidth - w - 8) });
  }, [anchor, sub]);
  useEffect(() => {
    const d = (e) => !ref.current?.contains(e.target) && !anchor.contains(e.target) && onClose();
    const k = (e) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", d); window.addEventListener("keydown", k); window.addEventListener("resize", onClose);
    document.addEventListener("scroll", onClose, true);
    return () => { document.removeEventListener("mousedown", d); window.removeEventListener("keydown", k); window.removeEventListener("resize", onClose); document.removeEventListener("scroll", onClose, true); };
  }, [anchor, onClose]);
  const Item = ({ ic, label, a, arrow, onClick }) => <button className="mn-item" onClick={() => (onClick ? onClick() : (run(a, p), onClose()))}><span><Icon name={ic} size={18} /></span>{label}{arrow && <em><Icon name={sub === a ? "up" : "right"} size={16} /></em>}</button>;
  return createPortal(
    <div className="mn" ref={ref} style={pos} role="menu">
      <Item ic="open" label="Open" a="open" /><Item ic="generator" label="Open in the generator" a="generator" /><Item ic="details" label="Quick view" a="quick" /><Item ic="fullscreen" label="View fullscreen" a="fullscreen" />
      <hr /><Item ic="info" label="View info" a="info" />
      <hr /><Item ic="copy" label="Copy as..." a="copy" arrow onClick={() => setSub(sub === "copy" ? null : "copy")} />
      {sub === "copy" && <div className="mn-sub">{["HEX", "RGB", "HSL", "CSS", "JSON", "Tailwind"].map((f) => <button key={f} onClick={() => { run("copyas:" + f, p); onClose(); }}>{f}</button>)}</div>}
      <Item ic="upload" label="Export" a="export" /><Item ic="library" label="Save" a="save" />
      <hr /><Item ic="layers" label="Explore similar" a="similar" />
      <Item ic="explore" label="More tools" a="tools" arrow onClick={() => setSub(sub === "tools" ? null : "tools")} />
      {sub === "tools" && <div className="mn-sub">{[["Contrast checker", "tool:contrast"], ["Palette visualizer", "tool:studio"], ["Colour details", "tool:details"]].map(([l, a]) => <button key={a} onClick={() => { run(a, p); onClose(); }}>{l}</button>)}</div>}
    </div>, document.body);
}

export function usePaletteActions({ onSimilar, onTag } = {}) {
  const user = currentUser();
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [, bump] = useState(0);
  const say = (m) => { setToast(m); clearTimeout(say.t); say.t = setTimeout(() => setToast(""), 1600); };
  const copy = (t) => navigator.clipboard?.writeText(t).then(() => say(`Copied ${t.length > 28 ? "to clipboard" : t}`));

  const like = (p) => { if (!user) return setModal({ type: "signin", p, why: "like palettes" }); toggleLike(p).then(() => bump((n) => n + 1)).catch((e) => say(e.message)); };
  const run = (a, p) => {
    const LOCKED = { export: "export palettes", save: "save palettes", "tool:studio": "use the Studio", "tool:contrast": "use the contrast checker" };
    if (!user && LOCKED[a]) return setModal({ type: "signin", p, why: LOCKED[a] });
    if (a === "open") return location.assign(`palette.html?id=${p.id}`);
    if (a === "generator") return openIn("generator.html", p.colors, p);
    if (a === "similar") return onSimilar ? onSimilar(p) : location.assign(`explore.html?similar=${p.id}`);
    if (a.startsWith("copyas:")) return copy(textFor(p, a.slice(7)));
    if (a === "tool:contrast") return openIn("generator.html#contrast", p.colors, p);
    if (a === "tool:studio") return openIn("studio.html", p.colors, p);
    if (a === "tool:details") return openIn("generator.html#details", p.colors, p);
    setModal({ type: a, p });
  };
  const close = () => setModal(null);
  const m = modal?.p;
  const ui = (<>
    {modal?.type === "quick" && <QuickView p={m} onClose={close} copy={copy} />}
    {modal?.type === "export" && <ExportModal p={m} onClose={close} copy={copy} />}
    {modal?.type === "info" && <InfoModal p={m} onClose={close} onTag={(t) => { close(); onTag ? onTag(t) : location.assign(`explore.html?q=${encodeURIComponent(t)}`); }} />}
    {modal?.type === "fullscreen" && <Fullscreen p={m} onClose={close} copy={copy} />}
    {modal?.type === "save" && <SaveModal p={m} onClose={close} onSave={(name) => { addSaved({ name, colors: m.colors, style: m.style, harmony: m.harmony, generation_type: "explore" }).then(() => { close(); say("Saved to your themes"); }).catch((e) => say(e.message)); }} />}
    {modal?.type === "signin" && (
      <Modal title={`Sign in to ${modal.why}`} onClose={close}>
        <div className="ex-body"><p className="gen-note">Create a free account to like palettes, save them and reuse them in the Generator and Studio.</p>
          <div className="gen-actions"><a className="cn-btn" href={loginUrl()}>Sign in</a><a className="cn-btn ghost" href={registerUrl()}>Create account</a></div></div>
      </Modal>)}
    {toast && createPortal(<div className="gen-toast" role="status">{toast}</div>, document.body)}
  </>);
  return { run, like, copy, ui, user };
}

export function PaletteCard({ p, api }) {
  const [menu, setMenu] = useState(null);
  const n = likeCount(p.id), liked = isLiked(p.id, api.user?.email);
  return (
    <article className="pc">
      <a className="pc-strip" href={`palette.html?id=${p.id}`} aria-label={`Open ${p.name}`}>{p.colors.map((c) => <span key={c} style={{ background: c }}><b style={{ color: textOn(c) }}>{c.slice(1)}</b></span>)}</a>
      <div className="pc-meta">
        <h3 title={p.name}>{p.name}</h3>
        <button className={`pc-btn like ${liked ? "on" : ""}`} onClick={() => api.like(p)} aria-pressed={liked} aria-label={liked ? "Unlike" : "Like"}><Icon name="heart" filled={liked} />{fmtCount(n)}</button>
        <button className="pc-btn" onClick={() => api.run("quick", p)} aria-label="Quick view"><Icon name="eye" /></button>
        <button className={`pc-btn ${menu ? "open" : ""}`} onClick={(e) => setMenu(menu ? null : e.currentTarget)} aria-label="More options" aria-haspopup="menu"><Icon name="dots" filled /></button>
      </div>
      {menu && <Menu anchor={menu} p={p} onClose={() => setMenu(null)} run={api.run} />}
    </article>
  );
}
