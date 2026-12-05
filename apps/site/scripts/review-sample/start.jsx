import { createRoot } from "react-dom/client";
import { i18next } from "@pavy/i18n";
import { initReactI18next } from "react-i18next";
import korean from "product-locales/ko/admin.json";

await i18next.use(initReactI18next).init({
  lng: "ko",
  fallbackLng: "ko",
  defaultNS: "admin",
  ns: ["admin"],
  resources: {
    ko: {
      admin: {
        reviewInsights: korean.reviewInsights,
        reviewInsightsCrm: korean.reviewInsightsCrm,
      },
    },
  },
  interpolation: { escapeValue: false },
});
const root = document.getElementById("root");
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !event.defaultPrevented && parent !== window) {
    event.preventDefault();
    parent.postMessage({ type: "pavy-sample/close" }, location.origin);
  }
});
const panels = {
  "crm.html": () => import("./crm.jsx").then((module) => module.CrmSample),
  "map.html": () => import("./map.jsx").then((module) => module.MapSample),
  "source.html": () =>
    import("./source.jsx").then((module) => module.SourceSample),
};
const Component = await panels[location.pathname.split("/").pop()]();
createRoot(root).render(<Component />);
new ResizeObserver(() => {
  parent.postMessage(
    {
      type: "pavy-sample-height",
      height: Math.ceil(root.getBoundingClientRect().height),
    },
    location.origin,
  );
}).observe(root);
