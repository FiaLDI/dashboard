import { Suspense } from "react";
import { io } from "next/cache";
import { loadAssessments } from "@/controller/assessments-controller";
import { AssessmentsView } from "@/ui/pages/AssessmentsView";
import { ScreenGate } from "@/ui/pages/ScreenGate";
import { LoadingState } from "@/ui/states/ScreenStates";

async function AssessmentsScreen() {
  await io();
  const result = await loadAssessments();
  return (
    <ScreenGate result={result}>
      {(data) => <AssessmentsView data={data} />}
    </ScreenGate>
  );
}

export default function AssessmentsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AssessmentsScreen />
    </Suspense>
  );
}
