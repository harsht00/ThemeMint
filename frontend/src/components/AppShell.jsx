import SiteNav from "./SiteNav.jsx";
import Icon from "./Icon.jsx";
import { currentUser } from "../lib/auth.js";

export default function AppShell({ active, fill, children }) {
  const user = currentUser();
  const items = [
    ["generator", "generator", "Generator", "generator.html"],
    ["explore", "explore", "Explore", "explore.html"],
    ...(user ? [["studio", "studio", "Studio", "studio.html"], ["contrast", "contrast", "Contrast", "generator.html#contrast"], ["saved", "library", "Library", "saved.html"]] : []),
    ...(user?.role === "admin" ? [["admin", "admin", "Admin", "admin.html"]] : []),
  ];
  return (
    <div className="shell">
      <nav className="rail" aria-label="Tools">
        {items.map(([id, ic, label, href]) => (
          <a key={id} href={href} className={active === id ? "on" : ""} aria-current={active === id ? "page" : undefined}><i><Icon name={ic} /></i><span>{label}</span></a>
        ))}
      </nav>
      <div className="shell-main">
        <SiteNav compact />
        <div className={fill ? "shell-fill" : "shell-page"}>{children}</div>
      </div>
    </div>
  );
}
