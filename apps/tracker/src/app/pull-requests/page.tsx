import { Suspense } from "react";
import { io } from "next/cache";
import { loadPullRequests } from "@/controller/shell-controller";
import { PullRequestsView } from "@/ui/pages/PullRequestsView";
import { ScreenGate } from "@/ui/pages/ScreenGate";
import { LoadingState } from "@/ui/states/ScreenStates";

async function PullRequestsScreen() {
  await io();
  const result = await loadPullRequests();
  return (
    <ScreenGate result={result}>
      {(data) => <PullRequestsView data={data} />}
    </ScreenGate>
  );
}

export default function PullRequestsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <PullRequestsScreen />
    </Suspense>
  );
}
