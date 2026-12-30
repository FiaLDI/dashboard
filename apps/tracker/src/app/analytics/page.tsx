import { Suspense } from "react";
import { io } from "next/cache";
import { loadAnalytics } from "@/controller/analytics-controller";
import { AnalyticsView } from "@/ui/pages/AnalyticsView";
import { ScreenGate } from "@/ui/pages/ScreenGate";
import { LoadingState } from "@/ui/states/ScreenStates";

async function AnalyticsScreen() {
  await io();
  const result = await loadAnalytics();
  return (
    <ScreenGate result={result}>
      {(data) => <AnalyticsView data={data} />}
    </ScreenGate>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AnalyticsScreen />
    </Suspense>
  );
}
