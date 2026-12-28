import { useEffect, useMemo, useRef, useState } from "react";
import { contrast, textOn } from "../lib/color.js";
import { parseColor, toHex } from "../lib/recolor.js";

const UI_CSS = "[data-tm-h]{outline:2px dashed #7357E8!important;outline-offset:-2px;cursor:crosshair!important}[data-tm-s]{outline:2px solid #7357E8!important;outline-offset:-2px}body.tm-select *{cursor:crosshair!important}";
const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|LINK|META|BR|HEAD|TITLE)$/;
const HEX = /^#[0-9a-f]{6}$/i;
const SCOPES = [["this", "This element"], ["class", "Same class"], ["tag", "Same tag"], ["colour", "Same colour"]];
const hexOf = (v) => { const c = parseColor(v); return c && c.a > 0.05 ? toHex(c) : null; };

function effBg(el, win) {
  for (let e = el; e; e = e.parentElement) {
    const cs = win.getComputedStyle(e), bi = cs.backgroundImage || "";
    if (/gradient/.test(bi)) { const cols = (bi.match(/rgba?\([^)]*\)/g) || []).map(parseColor).filter((c) => c && c.a > 0.5); if (cols.length) return toHex({ r: cols.reduce((n, c) => n + c.r, 0) / cols.length, g: cols.reduce((n, c) => n + c.g, 0) / cols.length, b: cols.reduce((n, c) => n + c.b, 0) / cols.length }); }
    const c = parseColor(cs.backgroundColor); if (c && c.a > 0.6) return toHex(c);
  }
  return "#FFFFFF";
}

export function useSiteEditor({ themed, orig, pal, roles }) {
  const [tool, setTool] = useState("select");
  const [sel, setSel] = useState(null);
  const [edits, setEdits] = useState({});
  const [hist, setHist] = useState({ past: [], future: [] });
  const [scope, setScope] = useState("this");
  const [zoom, setZoom] = useState(1);
  const [tab, setTab] = useState("design");
  const [q, setQ] = useState("");
  const [grad, setGrad] = useState({ a: pal[0], b: pal[1], ang: 135 });
  const [, bump] = useState(0);
  const els = useRef([]), applied = useRef({}), base = useRef(new Map()), st = useRef({});
  st.current = { tool, edits, sel, scope };
  const doc = () => themed.current?.contentDocument;
  const swatches = useMemo(() => [...new Set([...pal, roles.background, roles.text, "#FFFFFF", "#111111"].map((c) => c.toUpperCase()))], [pal, roles]);

  const sync = (next) => {
    const prev = applied.current;
    for (const k of new Set([...Object.keys(prev), ...Object.keys(next)])) {
      const el = els.current[k]; if (!el) continue;
      const a = prev[k] || {}, b = next[k] || {};
      for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (a[p] === b[p]) continue;
        const key = k + ":" + p;
        if (b[p] == null) { const o = base.current.get(key); o && o.v ? el.style.setProperty(p, o.v, o.pr) : el.style.removeProperty(p); base.current.delete(key); }
        else { if (!base.current.has(key)) base.current.set(key, { v: el.style.getPropertyValue(p), pr: el.style.getPropertyPriority(p) }); el.style.setProperty(p, b[p], "important"); }
      }
    }
    applied.current = JSON.parse(JSON.stringify(next));
  };
  const commit = (next) => { setHist((h) => ({ past: [...h.past.slice(-49), st.current.edits], future: [] })); setEdits(next); sync(next); };
  const undo = () => setHist((h) => { if (!h.past.length) return h; const prev = h.past[h.past.length - 1]; setEdits(prev); sync(prev); return { past: h.past.slice(0, -1), future: [st.current.edits, ...h.future] }; });
  const redo = () => setHist((h) => { if (!h.future.length) return h; const nx = h.future[0]; setEdits(nx); sync(nx); return { past: [...h.past, st.current.edits], future: h.future.slice(1) }; });

  const mark = (attr, i) => { const d = doc(); if (!d) return; d.querySelectorAll(`[${attr}]`).forEach((e) => e.removeAttribute(attr)); if (i != null) els.current[i]?.setAttribute(attr, ""); };
  const select = (i) => { setSel(i); mark("data-tm-s", i); setTab((t) => t); };
  const hover = (i) => mark("data-tm-h", i);
  useEffect(() => { const d = doc(); d?.body?.classList.toggle("tm-select", tool === "select"); if (tool !== "select") { mark("data-tm-h", null); } }, [tool]);

  const onKey = (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && k === "y") { e.preventDefault(); redo(); }
    else if (!mod && k === "v") setTool("select");
    else if (!mod && k === "p") setTool("view");
    else if (k === "escape") { select(null); }
    else if ((k === "delete" || k === "backspace") && st.current.sel != null) { e.preventDefault(); resetEl(st.current.sel); }
    else if (k === "enter" && st.current.sel != null) { const c = els.current[st.current.sel]?.firstElementChild; c && select(els.current.indexOf(c)); }
    else if (k === "enter" || (e.shiftKey && k === "enter")) { /* handled above */ }
  };
  useEffect(() => { window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); });

  const attach = () => {
    const d = doc(); if (!d?.body) return;
    els.current = [...d.querySelectorAll("body, body *")];
    applied.current = {}; base.current = new Map();
    if (!d.getElementById("tm-ui")) { const s = d.createElement("style"); s.id = "tm-ui"; s.textContent = UI_CSS; d.head.appendChild(s); }
    d.body.classList.toggle("tm-select", st.current.tool === "select");
    d.addEventListener("mouseover", (e) => { if (st.current.tool === "select") { const i = els.current.indexOf(e.target); i >= 0 && hover(i); } });
    d.addEventListener("mouseleave", () => hover(null));
    d.addEventListener("click", (e) => { if (st.current.tool !== "select") return; e.preventDefault(); e.stopPropagation(); const i = els.current.indexOf(e.target); if (i >= 0) select(i); }, true);
    d.addEventListener("keydown", onKey);
    sync(st.current.edits);
    if (st.current.sel != null) mark("data-tm-s", st.current.sel);
    bump((n) => n + 1);
  };
  const cleanHtml = () => {
    const d = doc(); if (!d) return "";
    const c = d.documentElement.cloneNode(true);
    c.querySelectorAll("[data-tm-h],[data-tm-s]").forEach((e) => { e.removeAttribute("data-tm-h"); e.removeAttribute("data-tm-s"); });
    c.querySelector("#tm-ui")?.remove(); c.querySelector("body")?.classList.remove("tm-select");
    return "<!DOCTYPE html>\n" + c.outerHTML;
  };

  const targets = (i, prop) => {
    const el = els.current[i], s = st.current.scope; if (!el || s === "this") return [i];
    if (s === "class") { const c = el.classList[0]; return c ? els.current.flatMap((e, k) => (e.classList.contains(c) ? [k] : [])) : [i]; }
    if (s === "tag") return els.current.flatMap((e, k) => (e.tagName === el.tagName ? [k] : []));
    const od = orig.current?.contentDocument; if (!od) return [i];
    const oe = [...od.querySelectorAll("body, body *")], cp = { color: "color", background: "backgroundColor", "border-color": "borderTopColor" }[prop] || "color", w = od.defaultView;
    const v = w.getComputedStyle(oe[i])[cp];
    return oe.flatMap((e, k) => (w.getComputedStyle(e)[cp] === v ? [k] : []));
  };
  const setProps = (dict) => {
    if (st.current.sel == null) return;
    const next = { ...st.current.edits };
    targets(st.current.sel, Object.keys(dict)[0]).forEach((k) => { if (SKIP.test(els.current[k]?.tagName)) return; const m = { ...(next[k] || {}) }; for (const [p, v] of Object.entries(dict)) v == null ? delete m[p] : (m[p] = v); Object.keys(m).length ? (next[k] = m) : delete next[k]; });
    commit(next);
  };
  const resetEl = (i) => { const next = { ...st.current.edits }; delete next[i]; commit(next); };
  const resetAll = () => commit({});
  const count = Object.keys(edits).length;

  const el = sel != null ? els.current[sel] : null, win = doc()?.defaultView;
  const cs = el && win ? win.getComputedStyle(el) : null;
  const info = cs && {
    tag: el.tagName.toLowerCase(), cls: [...el.classList].slice(0, 2).join("."), text: [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").slice(0, 40),
    color: hexOf(cs.color), bg: hexOf(cs.backgroundColor), border: parseFloat(cs.borderTopWidth) > 0 ? hexOf(cs.borderTopColor) : null,
    radius: parseFloat(cs.borderTopLeftRadius) || 0, opacity: +cs.opacity, bw: parseFloat(cs.borderTopWidth) || 0,
    ratio: contrast(hexOf(cs.color) || "#000000", effBg(el, win)), hasText: [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
  };
  const mine = (sel != null && edits[sel]) || {};

  const Chips = ({ value, onPick, none }) => (
    <div className="ie-chips">{none && <button className="ie-none" title="No fill" onClick={() => onPick("transparent")}>None</button>}
      {swatches.map((c) => <button key={c} style={{ background: c }} className={value?.toUpperCase() === c ? "on" : ""} title={c} onClick={() => onPick(c)} aria-label={c} />)}</div>
  );
  const ColorRow = ({ label, value, prop, extra, none, auto }) => (
    <div className="ie-row"><div className="ie-head"><span>{label}</span>
      <div><input type="color" value={value && HEX.test(value) ? value : "#000000"} onChange={(e) => setProps({ [prop]: e.target.value, ...extra })} aria-label={`${label} colour`} />
        <input className="ie-hex" key={value} defaultValue={(value || "none").replace("#", "").toUpperCase()} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} onBlur={(e) => { const v = "#" + e.target.value.replace("#", ""); HEX.test(v) && setProps({ [prop]: v, ...extra }); }} />
        {mine[prop] != null && <button className="ie-x" title="Back to automatic" onClick={() => setProps({ [prop]: null, ...(extra ? Object.fromEntries(Object.keys(extra).map((k) => [k, null])) : {}) })}>Reset</button>}</div></div>
      <Chips value={value} onPick={(c) => setProps({ [prop]: c, ...extra })} none={none} /></div>
  );

  const layers = useMemo(() => {
    const out = [];
    els.current.forEach((e, i) => { if (SKIP.test(e.tagName) || e.closest("svg") && e.tagName !== "svg") return; let d = 0; for (let p = e.parentElement; p && p.tagName !== "HTML"; p = p.parentElement) d++; if (d > 9) return;
      const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").slice(0, 22);
      out.push({ i, d, tag: e.tagName.toLowerCase(), cls: e.id ? "#" + e.id : e.classList[0] ? "." + e.classList[0] : "", t }); });
    return out;
  }, [els.current.length, sel === null ? 0 : 1, edits]);
  const shown = q ? layers.filter((l) => (l.tag + l.cls + l.t).toLowerCase().includes(q.toLowerCase())) : layers;
  useEffect(() => { document.querySelector(".ie-layer.on")?.scrollIntoView({ block: "nearest" }); }, [sel]);

  const toolbar = (
    <div className="ie-bar">
      <div className="ie-grp"><button className={tool === "select" ? "on" : ""} onClick={() => setTool("select")} title="Select (V)">Select</button><button className={tool === "view" ? "on" : ""} onClick={() => setTool("view")} title="Preview - use the page normally (P)">Preview</button></div>
      <div className="ie-grp"><button onClick={undo} disabled={!hist.past.length} title="Undo (Ctrl+Z)">Undo</button><button onClick={redo} disabled={!hist.future.length} title="Redo (Ctrl+Shift+Z)">Redo</button></div>
      <div className="ie-grp"><button onClick={() => setZoom(Math.max(0.5, +(zoom - 0.1).toFixed(1)))} aria-label="Zoom out">-</button><button className="ie-z" onClick={() => setZoom(1)} title="Reset zoom">{Math.round(zoom * 100)}%</button><button onClick={() => setZoom(Math.min(1.5, +(zoom + 0.1).toFixed(1)))} aria-label="Zoom in">+</button></div>
      <span className="ie-hint">{tool === "select" ? "Click anything on the page to edit it" : "Preview mode, the page behaves normally"}</span>
      {count > 0 && <button className="ie-reset" onClick={resetAll}>Reset {count} edit{count > 1 ? "s" : ""}</button>}
    </div>
  );

  const inspector = (
    <aside className="ie-insp">
      <div className="ie-tabs"><button className={tab === "design" ? "on" : ""} onClick={() => setTab("design")}>Design</button><button className={tab === "layers" ? "on" : ""} onClick={() => setTab("layers")}>Layers</button></div>
      {tab === "design" && (info ? (
        <div className="ie-body">
          <div className="ie-sel"><b>&lt;{info.tag}&gt;</b><span>{info.cls ? "." + info.cls : ""} {info.text && `"${info.text}"`}</span>
            <div><button onClick={() => { const p = el.parentElement; p && p.tagName !== "HTML" && select(els.current.indexOf(p)); }} title="Select parent">Parent</button><button onClick={() => { const c = el.firstElementChild; c && select(els.current.indexOf(c)); }} title="Select child (Enter)">Child</button>{edits[sel] && <button onClick={() => resetEl(sel)}>Reset</button>}</div></div>
          <h4>Apply to</h4>
          <div className="st-seg ie-scope">{SCOPES.map(([k, l]) => <button key={k} className={scope === k ? "on" : ""} onClick={() => setScope(k)}>{l}</button>)}</div>
          {info.hasText && <ColorRow label="Text" prop="color" value={info.color} />}
          <ColorRow label="Fill" prop="background" value={info.bg} none />
          <div className="ie-row"><div className="ie-head"><span>Gradient fill</span></div>
            <div className="ie-grad"><select value={grad.a} onChange={(e) => setGrad({ ...grad, a: e.target.value })}>{swatches.map((c) => <option key={c} value={c}>{c.slice(1)}</option>)}</select><select value={grad.b} onChange={(e) => setGrad({ ...grad, b: e.target.value })}>{swatches.map((c) => <option key={c} value={c}>{c.slice(1)}</option>)}</select>
              <input type="range" min="0" max="360" value={grad.ang} onChange={(e) => setGrad({ ...grad, ang: +e.target.value })} aria-label="Angle" /><span>{grad.ang}°</span></div>
            <div className="ie-gprev" style={{ background: `linear-gradient(${grad.ang}deg, ${grad.a}, ${grad.b})` }} /><button className="ie-apply" onClick={() => setProps({ background: `linear-gradient(${grad.ang}deg, ${grad.a}, ${grad.b})`, color: textOn(grad.a) })}>Apply gradient</button></div>
          <ColorRow label="Stroke" prop="border-color" value={info.border} extra={info.bw ? undefined : { "border-style": "solid", "border-width": "2px" }} />
          <div className="ie-row ie-sliders">
            <label>Corner radius <b>{Math.round(mine["border-radius"] ? parseFloat(mine["border-radius"]) : info.radius)}px</b><input type="range" min="0" max="48" value={mine["border-radius"] ? parseFloat(mine["border-radius"]) : info.radius} onChange={(e) => setProps({ "border-radius": e.target.value + "px" })} /></label>
            <label>Opacity <b>{Math.round((mine.opacity ?? info.opacity) * 100)}%</b><input type="range" min="0" max="100" value={Math.round((mine.opacity ?? info.opacity) * 100)} onChange={(e) => setProps({ opacity: String(e.target.value / 100) })} /></label>
          </div>
          {info.hasText && <div className={`ie-contrast ${info.ratio >= 4.5 ? "ok" : info.ratio >= 3 ? "mid" : "bad"}`}>Text contrast {info.ratio.toFixed(2)}:1, {info.ratio >= 7 ? "AAA" : info.ratio >= 4.5 ? "AA" : info.ratio >= 3 ? "AA large only" : "Fails, hard to read"}</div>}
        </div>
      ) : <p className="ie-empty">{tool === "select" ? "Click an element on the page, or pick one from Layers, to change its colours." : "Switch to Select (V) to edit."}</p>)}
      {tab === "layers" && (
        <div className="ie-body"><input className="ie-search" placeholder="Search layers..." value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="ie-layers">{shown.map((l) => <button key={l.i} className={`ie-layer ${sel === l.i ? "on" : ""}`} style={{ paddingLeft: 8 + (q ? 0 : l.d * 12) }} onClick={() => { select(l.i); els.current[l.i]?.scrollIntoView({ block: "center" }); }} onMouseEnter={() => hover(l.i)} onMouseLeave={() => hover(null)}>
            <code>{l.tag}</code><em>{l.cls}</em><span>{l.t}</span>{edits[l.i] && <i title="edited" />}</button>)}</div></div>)}
    </aside>
  );

  const zoomStyle = { transform: `scale(${zoom})`, width: `${100 / zoom}%`, height: `${100 / zoom}%` };
  return { toolbar, inspector, attach, cleanHtml, zoomStyle, edited: count };
}
