import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { isInAppWebView } from "./lib/config";
import { initializeMetaPixel } from "./lib/metaPixel";

initializeMetaPixel();

const params = new URLSearchParams(window.location.search);
const isStripeReturn =
  params.has("cs") || params.has("session_id") || params.has("session");

if (
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  !isInAppWebView() &&
  !isStripeReturn
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(() => {
        // Ignore SW registration failure
      });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
