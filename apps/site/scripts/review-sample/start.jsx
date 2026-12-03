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
const crm = location.pathname.endsWith("/crm.html");
if (crm) {
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      parent.postMessage({ type: "pavy-sample/close" }, location.origin);
    }
  });
}
const Component = crm
  ? (await import("./crm.jsx")).CrmSample
  : (await import("./map.jsx")).MapSample;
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
