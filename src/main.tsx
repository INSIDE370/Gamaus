// Point d'entrée de l'application côté navigateur.
// Il monte la racine React et charge les styles globaux.
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const racine = document.getElementById("root")!;
const application = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (racine.hasChildNodes()) hydrateRoot(racine, application);
else createRoot(racine).render(application);
