import { useEffect, useMemo, useState } from "react";
import AppShell from "../components/AppShell.jsx";
import Icon from "../components/Icon.jsx";
import { PaletteCard, usePaletteActions } from "../components/PaletteUI.jsx";
import { requireLogin } from "../lib/auth.js";
import { listSaved, updateSaved, removeSaved, openIn } from "../lib/store.js";
import { likedPalettes } from "../lib/likes.js";
import { paletteFromId } from "../lib/library.js";
import { exportCss, download } from "../lib/color.js";

export default function SavedPage() {
  const ok = useMemo(() => requireLogin(), []);
  const api = usePaletteActions();
  const [tab, setTab] = useState(location.hash === "#liked" ? "liked" : "saved");
  const [list, setList] = useState(null);
  const [liked, setLiked] = useState(null);
  const [err, setErr] = useState("");

  const refresh = () => listSaved().then(setList).catch((e) => setErr(e.message));
  useEffect(() => { if (ok) { refresh(); likedPalettes().then((rows) => setLiked(rows.map((l) => paletteFromId(l.id) || { ...l, tags: { colors: [], styles: [], topics: [] } }))).catch(() => setLiked([])); } }, [ok]);
  if (!ok) return null;

  return (
    <AppShell active="saved">
      <div className="ex">
        <header className="ex-head"><h1>Library</h1>
          <div className="ex-chips" role="tablist"><button role="tab" className={tab === "saved" ? "on" : ""} onClick={() => setTab("saved")}>Saved themes{list ? ` (${list.length})` : ""}</button><button role="tab" className={tab === "liked" ? "on" : ""} onClick={() => setTab("liked")}>Liked palettes</button></div></header>
        {err && <p className="sx-err" role="alert">{err}</p>}

        {tab === "liked" && (liked == null ? <p className="ex-count">Loading...</p> : liked.length ? <div className="ex-grid">{liked.map((p) => <PaletteCard key={p.id} p={p} api={api} />)}</div>
          : <div className="sv-empty"><div><Icon name="library" size={36} /></div><h2>No liked palettes yet</h2><p>Tap the heart on any palette in Explore.</p><a className="cn-btn big" href="explore.html">Explore palettes</a></div>)}

        {tab === "saved" && (list == null ? <p className="ex-count">Loading...</p> : !list.length ? (
          <div className="sv-empty"><div><Icon name="library" size={36} /></div><h2>Nothing saved yet</h2><p>Generate a palette you like and press Save.</p><a className="cn-btn big" href="generator.html">Open the generator</a></div>
        ) : (
          <div className="ex-grid">
            {list.map((t) => (
              <article key={t.id} className="ex-card">
                <div className="ex-strip">{t.colors.map((c) => <span key={c} style={{ background: c }}><b>{c.slice(1)}</b></span>)}</div>
                <div className="sv-body">
                  <input defaultValue={t.name} aria-label="Theme name" onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== t.name) updateSaved(t.id, v).then(refresh).catch((x) => setErr(x.message)); }} />
                  <small>{[t.style, t.harmony].filter(Boolean).join(", ")}, {new Date(t.saved_at + "Z").toLocaleDateString()}</small>
                  <div className="sv-acts">
                    <button onClick={() => openIn("generator.html", t.colors, t)}>Edit</button>
                    <button onClick={() => openIn("studio.html", t.colors, t)}>Preview</button>
                    <button onClick={() => download(`${t.name}.css`, exportCss(t.colors))}>Export CSS</button>
                    <button className="del" onClick={() => { if (window.confirm(`Delete "${t.name}"?`)) removeSaved(t.id).then(refresh).catch((x) => setErr(x.message)); }}>Delete</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ))}
        {api.ui}
      </div>
    </AppShell>
  );
}
