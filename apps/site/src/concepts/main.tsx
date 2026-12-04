import "./concepts.css";
import { createRoot } from "react-dom/client";
import { PavyLogo } from "@pavy/ui";
import { BuyerConcept } from "./BuyerConcept";
import { OperatorConcept } from "./OperatorConcept";

const view = new URLSearchParams(location.search).get("view");
const operator = view === "archive-operator";
if (!operator && view !== "buyer") {
  location.replace("/concepts/content/");
} else {
  document.title = operator
    ? "Pavy.ai · 챗봇과 스마트 CRM"
    : "Pavy.ai · 구매자 시점";
  document.documentElement.dataset.view = operator ? "operator" : "buyer";

  createRoot(document.getElementById("root")!).render(
    <>
      <a className="skip-link" href="#story">
        본문으로 이동
      </a>
      <header className="mast">
        <div className="mast-inner">
          <a
            href={operator ? "/concepts/" : "?view=buyer"}
            className="wordmark"
            aria-label="Pavy.ai 제품 체험 첫 화면"
          >
            <PavyLogo variant="icon" size={24} theme="light" />
            <PavyLogo variant="horizontal" size={29} theme="light" />
          </a>
          {operator ? (
            <nav className="product-nav" aria-label="제품 둘러보기">
              <a href="#consultation">챗봇</a>
              <a href="#review-map">스마트 CRM</a>
              <a href="#install">설치 안내</a>
            </nav>
          ) : (
            <nav aria-label="디자인 검토">
              <a href="?view=buyer" aria-current="page">
                구매자 시점
              </a>
              <a href="/concepts/content/">콘텐츠 구성안</a>
            </nav>
          )}
        </div>
      </header>
      {operator ? <OperatorConcept /> : <BuyerConcept />}
    </>,
  );
}
