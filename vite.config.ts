import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function apercuPrerendu(): Plugin {
  return {
    name: "apercu-prerendu",
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const brut = req.url?.split("?")[0] ?? "/";
        if (brut === "/" || path.extname(brut)) {
          next();
          return;
        }
        const propre = brut.replace(/\/$/, "");
        if (/^\/(panier|commander|paiement|facture|suivi)(\/|$)/.test(propre)) {
          req.url = "/application.html";
          next();
          return;
        }
        const fichier = path.join(server.config.root, "dist", propre, "index.html");
        req.url = fs.existsSync(fichier) ? `${propre}/index.html` : "/404.html";
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apercuPrerendu()],
});
