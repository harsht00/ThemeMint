import { useEffect, useMemo, useRef, useState } from "react";
import AppShell from "../components/AppShell.jsx";
import { PaletteCard, usePaletteActions } from "../components/PaletteUI.jsx";
import { getLibrary, byId, similarTo, COLOR_TAGS, STYLE_TAGS, TOPIC_TAGS } from "../lib/library.js";
import { allLikeCounts, recentLikes } from "../lib/likes.js";

const STEP = 24;
const ORDERS = ["Trending", "Popular", "Random"];
const SWATCH = { Red: "#E5484D", Orange: "#F97316", Yellow: "#FACC15", Green: "#22A559", Teal: "#14B8A6", Blue: "#3B82F6", Purple: "#8B5CF6", Pink: "#EC4899", Brown: "#92643A", Gray: "#9CA3AF" };

function Drop({ label, count, children }) {
  const [open, setOpen] = useState(false), ref = useRef(null);
  useEffect(() => { const d = (e) => !ref.current?.contains(e.target) && setOpen(false); document.addEventListener("mousedown", d); return () => document.removeEventListener("mousedown", d); }, []);
  return <div className="fl-drop" ref={ref}><button className={count ? "on" : ""} onClick={() => setOpen(!open)} aria-expanded={open}>{label}{count ? `, ${count}` : ""}</button>{open && <div className="fl-panel">{children}</div>}</div>;
}

export default function ExplorePage() {
  const lib = useMemo(() => getLibrary(), []);
  const params = useMemo(() => new URLSearchParams(location.search), []);
  const [q, setQ] = useState(params.get("q") || "");
  const [f, setF] = useState({ colors: [], styles: [], topics: [] });
  const [order, setOrder] = useState("Trending");
  const [similar, setSimilar] = useState(() => (params.get("similar") ? byId(params.get("similar")) : null));
  const [n, setN] = useState(STEP);
  const sentinel = useRef(null);
  const seed = useRef(Math.random());
  const api = usePaletteActions({ onSimilar: (p) => { setSimilar(p); setN(STEP); document.querySelector(".shell-page")?.scrollTo({ top: 0, behavior: "smooth" }); }, onTag: (t) => setQ(t) });

  const toggle = (k, v) => { setF((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] })); setN(STEP); };
  const list = useMemo(() => {
    if (similar) return similarTo(similar, 120);
    const t = q.trim().toLowerCase().replace("#", "");
    const rows = lib.filter((p) => (!f.colors.length || f.colors.every((c) => p.tags.colors.includes(c))) &&
      (!f.styles.length || f.styles.every((s) => p.tags.styles.includes(s))) && (!f.topics.length || f.topics.every((x) => p.tags.topics.includes(x))) && (!t || p.key.includes(t)));
    const likes = allLikeCounts();
    const score = { Trending: (p) => recentLikes(p.id) * 10 + (likes[p.id] || 0) + p.q, Popular: (p) => (likes[p.id] || 0) * 10 + p.q, Random: (p) => Math.sin((p.idx + 1) * 9301 * seed.current) }[order];
    return [...rows].sort((a, b) => score(b) - score(a));
  }, [lib, q, f, order, similar]);

  useEffect(() => {
    const el = sentinel.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setN((v) => v + STEP), { rootMargin: "700px" });
    io.observe(el); return () => io.disconnect();
  }, [list.length]);

  const active = [...f.colors, ...f.styles, ...f.topics];
  return (
    <AppShell active="explore">
      <div className="ex">
        <header className="ex-head">
          <h1>{similar ? <>Similar to <span>{similar.name}</span></> : "Trending palettes"}</h1>
          <p>{lib.length.toLocaleString()} colour combinations. Like them, view every colour value, export, or open them in the generator.</p>
          {similar ? <button className="cn-btn ghost" onClick={() => { setSimilar(null); history.replaceState(null, "", "explore.html"); }}>Back to all palettes</button> : (<>
            <div className="fl-bar">
              <input className="ex-search" placeholder="Search with colours, topics, styles or HEX values..." value={q} onChange={(e) => { setQ(e.target.value); setN(STEP); }} aria-label="Search palettes" />
              <Drop label="Colors" count={f.colors.length}><div className="fl-swatches">{COLOR_TAGS.map((c) => <button key={c} className={f.colors.includes(c) ? "on" : ""} onClick={() => toggle("colors", c)} title={c}><i style={{ background: SWATCH[c] }} />{c}</button>)}</div></Drop>
              <Drop label="Styles" count={f.styles.length}><div className="fl-list">{STYLE_TAGS.map((s) => <button key={s} className={f.styles.includes(s) ? "on" : ""} onClick={() => toggle("styles", s)}>{s}</button>)}</div></Drop>
              <Drop label="Topics" count={f.topics.length}><div className="fl-list">{TOPIC_TAGS.map((s) => <button key={s} className={f.topics.includes(s) ? "on" : ""} onClick={() => toggle("topics", s)}>{s}</button>)}</div></Drop>
              <Drop label={`Order: ${order}`}><div className="fl-list col">{ORDERS.map((o) => <button key={o} className={order === o ? "on" : ""} onClick={() => { setOrder(o); setN(STEP); }}>{o}</button>)}</div></Drop>
            </div>
            {(active.length > 0 || q) && <div className="fl-active">{active.map((t) => <span key={t}>{t}</span>)}<button onClick={() => { setF({ colors: [], styles: [], topics: [] }); setQ(""); }}>Clear all</button></div>}
          </>)}
        </header>

        {!list.length ? <div className="ex-empty"><h3>No palettes found</h3><p>It seems we cannot find any results based on your search.</p></div> : (
          <div className="ex-grid">{list.slice(0, n).map((p) => <PaletteCard key={p.id} p={p} api={api} />)}</div>)}
        {list.length > 0 && <p className="ex-count" ref={sentinel}>Showing {Math.min(n, list.length).toLocaleString()} of {list.length.toLocaleString()} palettes{n < list.length && <>, <button onClick={() => setN(n + STEP * 4)}>Load more</button></>}</p>}
        {api.ui}
      </div>
    </AppShell>
  );
}
