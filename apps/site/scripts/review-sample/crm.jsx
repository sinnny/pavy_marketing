import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "@pavy/auth-react";
import { AdminApiClientContext } from "@/shared/api/admin-api-context.js";
import { ReviewCrmPanel } from "@/pages/review-insights/crm/crm-panel.js";
import { emptyReviewCrm } from "@/mocks/data/review-intelligence/crm.js";
import { linenShirtSpec } from "@/mocks/data/review-intelligence/spec-linen-shirt.js";

const overview = emptyReviewCrm(linenShirtSpec);
const { scope } = overview;
const snapshots = new Map([
  ["crm", overview],
  [
    "recommendations",
    {
      schemaVersion: "crm-recommendations.v1",
      scope,
      status: "unavailable",
      generatedAt: null,
      recommendations: [],
    },
  ],
  [
    "publications",
    {
      schemaVersion: "crm-publications.v1",
      scope,
      ratesEnabled: false,
      publications: [],
    },
  ],
  [
    "usage-summary",
    {
      scope,
      windowStart: "2026-10-08T15:00:00Z",
      windowEnd: "2026-11-07T15:00:00Z",
      insightOpenCount: 0,
      actionViewCount: 0,
      distinctActorCount: 0,
      feedbackOfferedCount: 0,
      feedbackSubmittedCount: 0,
      positiveFeedbackCount: 0,
      negativeFeedbackCount: 0,
      limitations: ["운영 이력이 없는 읽기 전용 샘플이에요."],
    },
  ],
]);
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
// The product's read-only CRM snapshot has no write service or signed-in operator.
const sampleClient = {
  async get(path) {
    const key = path.split("/").pop();
    if (!snapshots.has(key)) throw new Error("샘플에 없는 요청이에요.");
    return { success: true, data: snapshots.get(key), error: null };
  },
};

export function CrmSample() {
  return (
    <AuthContext.Provider value={{ user: null }}>
      <AdminApiClientContext.Provider value={sampleClient}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <ReviewCrmPanel
              workspaceId={scope.workspaceId}
              productId={scope.productId}
              analysisVersion={scope.analysisVersion}
              corpusVersion={scope.corpusVersion}
              refreshAnalysis={() => queryClient.invalidateQueries()}
            />
          </MemoryRouter>
        </QueryClientProvider>
      </AdminApiClientContext.Provider>
    </AuthContext.Provider>
  );
}
