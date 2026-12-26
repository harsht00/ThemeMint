import { useMemo } from "react";
import AppShell from "../components/AppShell.jsx";
import { PaletteCard, usePaletteActions } from "../components/PaletteUI.jsx";
import Icon from "../components/Icon.jsx";
import { paletteFromId, similarTo } from "../lib/library.js";
import { likeCount, isLiked, fmtCount } from "../lib/likes.js";
import { textOn } from "../lib/color.js";
import { rgbStr, hslStr, cmykStr, colorName } from "../lib/convert.js";

export default function PalettePage() {
  const id = new URLSearchParams(location.search).get("id");
  const p = useMemo(() => paletteFromId(id), [id]);
  const api = usePaletteActions();
  const more = useMemo(() => (p ? similarTo(p, 8) : []), [p]);
  if (!p) return <AppShell active="explore"><div className="ex"><div className="ex-empty"><h3>Palette not found</h3><p>This link does not match a palette.</p><a className="cn-btn" href="explore.html">Browse palettes</a></div></div></AppShell>;
  const liked = isLiked(p.id, api.user?.email);
  return (
    <AppShell active="explore">
      <div className="pp">
        <div className="pp-strip">{p.colors.map((c) => <button key={c} style={{ background: c, color: textOn(c) }} onClick={() => api.copy(c)} title="Click to copy"><b>{c.slice(1)}</b><small>{colorName(c)}</small></button>)}</div>
        <div className="pp-head">
          <div><a className="st-link" href="explore.html">All palettes</a><h1>{p.name}</h1><div className="in-tags">{[...p.tags.colors, ...p.tags.styles, ...p.tags.topics].map((t) => <a key={t} href={`explore.html?q=${encodeURIComponent(t)}`}>{t}</a>)}</div></div>
          <div className="pp-actions">
            <button className={`pc-btn like big ${liked ? "on" : ""}`} onClick={() => api.like(p)}><Icon name="heart" filled={liked} />{fmtCount(likeCount(p.id))}</button>
            <button className="gen-btn" onClick={() => api.run("generator", p)}>Open in generator</button>
            <button className="gen-btn" onClick={() => api.run("tool:studio", p)}>Preview</button>
            <button className="gen-btn" onClick={() => api.run("quick", p)}>Quick view</button>
            <button className="gen-btn" onClick={() => api.run("fullscreen", p)}>Fullscreen</button>
            <button className="gen-btn" onClick={() => api.run("export", p)}>Export</button>
            <button className="gen-btn primary" onClick={() => api.run("save", p)}>Save</button>
          </div>
        </div>
        <div className="in-table-wrap"><table className="in-table big"><thead><tr><th>Colour</th><th>HEX</th><th>RGB</th><th>HSL</th><th>CMYK</th><th>Name</th></tr></thead>
          <tbody>{p.colors.map((c) => <tr key={c}><td><i style={{ background: c }} /></td><td>{c}</td><td>{rgbStr(c)}</td><td>{hslStr(c)}</td><td>{cmykStr(c)}</td><td>{colorName(c)}</td></tr>)}</tbody></table></div>
        <h2 className="pp-h2">Similar palettes</h2>
        <div className="ex-grid">{more.map((x) => <PaletteCard key={x.id} p={x} api={api} />)}</div>
        {api.ui}
      </div>
    </AppShell>
  );
}
