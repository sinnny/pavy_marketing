import { createRoot } from "react-dom/client";
import { PavyLogo } from "@pavy/ui";
import { BuyerConcept } from "./BuyerConcept";
import { OperatorConcept } from "./OperatorConcept";
import "./concepts.css";

const operator =
  new URLSearchParams(location.search).get("view") === "operator";
document.title = `Pavy.ai · ${operator ? "운영자" : "구매자"} 시점`;
document.documentElement.dataset.view = operator ? "operator" : "buyer";

createRoot(document.getElementById("root")!).render(
  <>
    <a className="skip-link" href="#story">
      본문으로 이동
    </a>
    <header className="mast">
      <div className="mast-inner">
        <a
          href="?view=buyer"
          className="wordmark"
          aria-label="Pavy.ai 제품 체험 첫 화면"
        >
          <PavyLogo
            variant="icon"
            size={24}
            theme={operator ? "dark" : "light"}
          />
          <PavyLogo
            variant="horizontal"
            size={29}
            theme={operator ? "dark" : "light"}
          />
        </a>
        <nav aria-label="체험 시점">
          <a href="?view=buyer" aria-current={operator ? undefined : "page"}>
            구매자 시점
          </a>
          <a href="?view=operator" aria-current={operator ? "page" : undefined}>
            운영자 시점
          </a>
        </nav>
      </div>
    </header>
    {operator ? <OperatorConcept /> : <BuyerConcept />}
  </>,
);
