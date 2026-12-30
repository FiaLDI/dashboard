import { Suspense } from "react";
import { io } from "next/cache";
import { loadPlan } from "@/controller/plan-controller";
import { PlanView } from "@/ui/pages/PlanView";
import { ScreenGate } from "@/ui/pages/ScreenGate";
import { LoadingState } from "@/ui/states/ScreenStates";

async function PlanScreen() {
  await io();
  const result = await loadPlan();
  return (
    <ScreenGate result={result}>{(data) => <PlanView data={data} />}</ScreenGate>
  );
}

export default function PlanPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <PlanScreen />
    </Suspense>
  );
}
