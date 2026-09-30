import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { StoreProvider } from "./lib/store";
import "./styles/app.css";
import { registerSW } from "./lib/reminders";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
);

// Installable on Android and desktop once deployed. Skipped inside frames (like a Claude preview).
if (window.top === window && location.protocol === "https:") registerSW();
