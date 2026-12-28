import { createRoot } from "react-dom/client";
import { initAuth, serverDown } from "./lib/auth.js";
import { initLikes } from "./lib/likes.js";
import HomePage from "./pages/HomePage.jsx";
import GeneratorPage from "./pages/GeneratorPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";
import StudioPage from "./pages/StudioPage.jsx";
import SavedPage from "./pages/SavedPage.jsx";
import PalettePage from "./pages/PalettePage.jsx";
import "./styles/site.css";
import "./styles/auth.css";
import "./styles/app.css";
import "./styles/preview.css";

const mounts = { "root-home": HomePage, "root-generator": GeneratorPage, "root-auth": LoginPage, "root-register": RegisterPage, "root-admin": AdminPage, "root-explore": ExplorePage, "root-studio": StudioPage, "root-saved": SavedPage, "root-palette": PalettePage };

(async () => {
await Promise.all([initAuth(), initLikes()]);
Object.entries(mounts).forEach(([id, C]) => { const el = document.getElementById(id); if (el) createRoot(el).render(<C />); });

if (serverDown) {
  const bar = Object.assign(document.createElement("div"), { className: "tm-down", textContent: "Can't reach the ThemeMint server. Start the backend (see backend/README.md), then refresh." });
  document.body.prepend(bar);
}
})();
