import { useState } from "react";
import Icon from "./Icon.jsx";
import { currentUser, logout, loginUrl, registerUrl } from "../lib/auth.js";

export const TOOLS = [
  { icon: "generator", color: "#7357E8", title: "Palette Generator", text: "Create harmonious palettes with one tap of the spacebar.", href: "generator.html", cta: "Start the Generator" },
  { icon: "explore", color: "#16A085", title: "Explore Palettes", text: "Browse ready-to-use colour combinations and themes.", href: "explore.html", cta: "Explore palettes" },
  { icon: "contrast", color: "#F07878", title: "Contrast Checker", text: "Check text and background contrast against WCAG levels.", href: "generator.html#contrast", cta: "Check contrast" },
  { icon: "studio", color: "#F4B942", title: "Palette Visualizer", text: "Preview palettes on sample layouts or on your own uploaded web page.", href: "studio.html", cta: "Open the visualizer" },
  { icon: "details", color: "#3B82F6", title: "Color Details", text: "HEX, RGB, HSL, shades and the best use for any colour.", href: "generator.html#details", cta: "See colour details" },
  { icon: "library", color: "#EC4899", title: "Saved Themes & Export", text: "Save, rename and reuse themes, then export as CSS or HTML.", href: "saved.html", cta: "Open saved themes" },
];

export default function SiteNav({ active, compact }) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const user = currentUser();
  return (
    <header className="cn-nav">
      <a href="index.html" className="cn-logo"><Icon name="logo" size={22} /> ThemeMint</a>
      <nav className={compact ? "cn-links compact" : "cn-links"}>
        <div className="cn-dropdown" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
          <button className="cn-link" aria-expanded={open} onClick={() => setOpen(!open)}>Tools</button>
          {open && (
            <div className="cn-menu">
              {TOOLS.map((t) => (
                <a key={t.title} href={t.href}><i style={{ background: t.color }}><Icon name={t.icon} size={18} /></i><span><b>{t.title}</b><small>{t.text}</small></span></a>
              ))}
            </div>
          )}
        </div>
        <a className={`cn-link ${active === "generator" ? "on" : ""}`} href="generator.html">Generator</a>
        <a className={`cn-link ${active === "explore" ? "on" : ""}`} href="explore.html">Explore</a>
        <a className={`cn-link ${active === "studio" ? "on" : ""}`} href="studio.html">Studio</a>
      </nav>
      <div className="cn-actions">
        {user ? (
          <div className="cn-user" onMouseLeave={() => setMenu(false)}>
            <button className="cn-avatar" onClick={() => setMenu(!menu)} aria-label="Account menu">{user.name[0].toUpperCase()}</button>
            {menu && (
              <div className="cn-umenu">
                <div><b>{user.name}</b><small>{user.email}</small></div>
                <a href="generator.html">Generator</a>
                <a href="saved.html">Library</a>
                {user.role === "admin" && <a href="admin.html">Admin dashboard</a>}
                <button onClick={async () => { await logout(); location.assign("index.html"); }}>Sign out</button>
              </div>
            )}
          </div>
        ) : (<>
          <a href={loginUrl()} className="cn-link">Sign in</a>
          <a href={registerUrl()} className="cn-btn">Sign up</a>
        </>)}
      </div>
    </header>
  );
}
