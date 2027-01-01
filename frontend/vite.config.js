import { defineConfig } from "vite";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  esbuild: { jsx: "automatic" },
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },     // the backend (uvicorn) runs on port 8000
  build: {
    rollupOptions: {
      input: {
        home: resolve(projectRoot, "index.html"),
        login: resolve(projectRoot, "login.html"),
        register: resolve(projectRoot, "register.html"),
        generator: resolve(projectRoot, "generator.html"),
        saved: resolve(projectRoot, "saved.html"),
        palette: resolve(projectRoot, "palette.html"),
        explore: resolve(projectRoot, "explore.html"),
        studio: resolve(projectRoot, "studio.html"),
        admin: resolve(projectRoot, "admin.html"),
      },
    },
  },
});
