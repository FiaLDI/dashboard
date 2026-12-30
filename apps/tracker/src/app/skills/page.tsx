import { Suspense } from "react";
import { io } from "next/cache";
import { loadSkills } from "@/controller/skills-controller";
import { ScreenGate } from "@/ui/pages/ScreenGate";
import { SkillsView } from "@/ui/pages/SkillsView";
import { LoadingState } from "@/ui/states/ScreenStates";

async function SkillsScreen({
  searchParams,
}: {
  searchParams: Promise<{ skill?: string }>;
}) {
  await io();
  const params = await searchParams;
  const result = await loadSkills(params.skill);
  return (
    <ScreenGate result={result}>
      {(data) => <SkillsView data={data} />}
    </ScreenGate>
  );
}

export default function SkillsPage({
  searchParams,
}: {
  searchParams: Promise<{ skill?: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState />}>
      <SkillsScreen searchParams={searchParams} />
    </Suspense>
  );
}
