import { useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import { currentUser, logout, requireAdmin } from "../lib/auth.js";
import { api } from "../lib/api.js";

const HARMONIES = ["Analogous", "Complementary", "Triadic", "Split Complementary", "Tetradic", "Monochromatic"];
const NAV = [["overview", "explore", "Overview"], ["users", "users", "Users"], ["categories", "tag", "Website categories"], ["rules", "list", "Theme rules"]];
const day = (t) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function AdminPage() {
  const me = currentUser();
  const ok = useMemo(() => requireAdmin(), []);
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [cats, setCats] = useState([]);
  const [rules, setRules] = useState([]);
  const [q, setQ] = useState("");
  const [newCat, setNewCat] = useState({ category_name: "", description: "" });
  const [rule, setRule] = useState({ category_id: "", rule_name: "", harmony_type: "Analogous", rule_description: "" });
  const [msg, setMsg] = useState("");
  const fail = (e) => { setMsg(e.message); setTimeout(() => setMsg(""), 3500); };

  const load = async () => {
    try {
      const [s, u, c, r] = await Promise.all([api("/admin/stats"), api("/admin/users"), api("/categories"), api("/rules")]);
      setStats(s); setUsers(u); setCats(c); setRules(r);
    } catch (e) { fail(e); }
  };
  useEffect(() => { if (ok) load(); }, [ok]);
  if (!ok || !me) return null;

  const act = (fn) => async (...a) => { try { await fn(...a); await load(); } catch (e) { fail(e); } };
  const setRole = act((u) => api(`/admin/users/${u.id}`, { method: "PATCH", body: { role: u.role === "admin" ? "USER" : "ADMIN" } }));
  const delUser = act((u) => window.confirm(`Delete ${u.email} and everything they saved?`) && api(`/admin/users/${u.id}`, { method: "DELETE" }));
  const addCat = act(async () => { await api("/admin/categories", { method: "POST", body: newCat }); setNewCat({ category_name: "", description: "" }); });
  const delCat = act((c) => window.confirm(`Delete "${c.name}" and its rules?`) && api(`/admin/categories/${c.id}`, { method: "DELETE" }));
  const addRule = act(async () => { await api("/admin/rules", { method: "POST", body: { ...rule, category_id: +rule.category_id } }); setRule({ ...rule, rule_name: "", rule_description: "" }); });
  const delRule = act((r) => api(`/admin/rules/${r.id}`, { method: "DELETE" }));

  const shown = users.filter((u) => (u.name + u.email).toLowerCase().includes(q.toLowerCase()));
  const week = stats?.signups || [], max = Math.max(1, ...week.map((w) => w.n)), by = stats?.by_style || [], maxS = Math.max(1, ...by.map((s) => s[1]));
  const catName = (id) => cats.find((c) => c.id === id)?.name || "-";
  const cards = stats ? [["Users", stats.users, "#7357E8"], ["Admins", stats.admins, "#16A085"], ["Saved themes", stats.themes, "#F4B942"], ["Palette likes", stats.likes, "#EC4899"], ["Categories", stats.categories, "#F07878"], ["Theme rules", stats.rules, "#3B82F6"]] : [];

  return (
    <div className="ad">
      <aside className="ad-side">
        <a href="index.html" className="ad-logo"><Icon name="logo" size={22} /> ThemeMint <small>Admin</small></a>
        {NAV.map(([id, ic, label]) => <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}><Icon name={ic} size={18} />{label}</button>)}
        <div className="ad-me"><b>{me.name}</b><small>{me.email}</small><a href="generator.html">Open generator</a>
          <button onClick={async () => { await logout(); location.assign("index.html"); }}>Sign out</button></div>
      </aside>

      <main className="ad-main">
        <header><h1>{NAV.find((n) => n[0] === tab)[2]}</h1><span>{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</span></header>
        {msg && <p className="ad-toast" role="alert">{msg}</p>}

        {tab === "overview" && (<>
          <div className="ad-stats">{cards.map(([k, v, c]) => <div key={k} style={{ "--c": c }}><small>{k}</small><b>{v}</b></div>)}</div>
          <div className="ad-grid">
            <section className="ad-card"><h3>New sign-ups, last 7 days</h3><div className="ad-bars">{week.map((w) => <div key={w.label}><i style={{ height: `${(w.n / max) * 100}%` }} title={w.n} /><small>{w.label}</small></div>)}</div></section>
            <section className="ad-card"><h3>Saved themes by style</h3>
              {!by.length && <p className="ad-empty">No themes saved yet.</p>}
              {by.map(([s, n]) => <div className="ad-hbar" key={s}><span>{s}</span><i style={{ width: `${(n / maxS) * 100}%` }} /><b>{n}</b></div>)}</section>
          </div>
          <section className="ad-card"><h3>Latest users</h3>{users.slice(0, 5).map((u) => <div className="ad-line" key={u.id}><b>{u.name}</b><span>{u.email}</span><em>{day(u.created)}</em></div>)}</section>
        </>)}

        {tab === "users" && (<>
          <input className="ad-search" placeholder="Search by name or email..." value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="ad-table"><table><thead><tr><th>User</th><th>Role</th><th>Joined</th><th /></tr></thead><tbody>
            {shown.map((u) => (
              <tr key={u.id}><td><b>{u.name}</b><small>{u.email}</small></td><td><span className={`pill ${u.role}`}>{u.role}</span></td><td>{day(u.created)}</td>
                <td className="ad-acts"><button onClick={() => setRole(u)} disabled={u.id === me.id}>{u.role === "admin" ? "Make user" : "Make admin"}</button>
                  <button className="del" onClick={() => delUser(u)} disabled={u.id === me.id}>Delete</button></td></tr>))}
            {!shown.length && <tr><td colSpan="4" className="ad-empty">No users found.</td></tr>}
          </tbody></table></div>
        </>)}

        {tab === "categories" && (
          <section className="ad-card">
            <p className="ad-note">Website categories. Users pick one in the Generator, and each category has its own theme rules.</p>
            <div className="ad-tags">{cats.map((c) => <span key={c.id} title={c.description || ""}>{c.name}<button aria-label={`Remove ${c.name}`} onClick={() => delCat(c)}>×</button></span>)}</div>
            <form className="ad-form" onSubmit={(e) => { e.preventDefault(); newCat.category_name.trim() && addCat(); }}>
              <input placeholder="New category name" value={newCat.category_name} onChange={(e) => setNewCat({ ...newCat, category_name: e.target.value })} />
              <input placeholder="Short description (optional)" value={newCat.description} onChange={(e) => setNewCat({ ...newCat, description: e.target.value })} /><button className="pri">Add category</button></form>
          </section>
        )}

        {tab === "rules" && (
          <section className="ad-card">
            <p className="ad-note">Theme rules decide which colour harmony the Generator suggests for a category.</p>
            <div className="ad-table"><table><thead><tr><th>Category</th><th>Rule</th><th>Harmony</th><th /></tr></thead><tbody>
              {rules.map((r) => <tr key={r.id}><td>{catName(r.category_id)}</td><td><b>{r.name}</b><small>{r.description}</small></td><td>{r.harmony}</td><td className="ad-acts"><button className="del" onClick={() => delRule(r)}>Delete</button></td></tr>)}
            </tbody></table></div>
            <form className="ad-form" onSubmit={(e) => { e.preventDefault(); rule.category_id && rule.rule_name.trim() && addRule(); }}>
              <select value={rule.category_id} onChange={(e) => setRule({ ...rule, category_id: e.target.value })}><option value="">Category...</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <input placeholder="Rule name" value={rule.rule_name} onChange={(e) => setRule({ ...rule, rule_name: e.target.value })} />
              <select value={rule.harmony_type} onChange={(e) => setRule({ ...rule, harmony_type: e.target.value })}>{HARMONIES.map((h) => <option key={h}>{h}</option>)}</select>
              <input placeholder="Description (optional)" value={rule.rule_description} onChange={(e) => setRule({ ...rule, rule_description: e.target.value })} /><button className="pri">Add rule</button></form>
          </section>
        )}
      </main>
    </div>
  );
}
