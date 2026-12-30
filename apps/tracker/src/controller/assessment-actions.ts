"use server";

import { revalidatePath } from "next/cache";
import { planAssessment } from "../application/usecase/plan-assessment";
import { recordAssessment } from "../application/usecase/record-assessment";
import { trackerPorts } from "../composition/tracker";
import { readSkillId, readString } from "./parse-form";
import type { ControllerResult } from "./result";

function fail(error: unknown, fallback: string): ControllerResult<never> {
  const message =
    error instanceof Error && error.message.trim() !== ""
      ? error.message
      : fallback;
  return { ok: false, message };
}

function refreshAssessments() {
  revalidatePath("/");
  revalidatePath("/skills");
  revalidatePath("/assessments");
}

function readResults(form: FormData): Array<{ skillId: string; score: number }> {
  const skillIds = form
    .getAll("resultSkillId")
    .filter((value): value is string => typeof value === "string");
  const scores = form.getAll("resultScore");
  return skillIds.map((skillId, index) => ({
    skillId,
    score: Number(String(scores[index] ?? "")),
  }));
}

export async function submitPlanAssessment(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const assessment = await planAssessment(trackerPorts(), {
      assessedOn: readString(form, "assessedOn"),
      kind: readString(form, "kind"),
      cadence: readString(form, "cadence"),
      prompt: readString(form, "prompt"),
      taskId: readSkillId(form, "taskId"),
    });
    refreshAssessments();
    return { ok: true, data: { id: assessment.id } };
  } catch (error) {
    return fail(error, "Не удалось запланировать проверку");
  }
}

export async function submitRecordAssessment(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const recorded = await recordAssessment(trackerPorts(), {
      assessmentId: readSkillId(form, "assessmentId"),
      assessedOn: readString(form, "assessedOn"),
      kind: readString(form, "kind"),
      cadence: readString(form, "cadence"),
      prompt: readString(form, "prompt"),
      outcome: readString(form, "outcome"),
      evidence: readString(form, "evidence"),
      taskId: readSkillId(form, "taskId"),
      results: readResults(form),
    });
    refreshAssessments();
    return { ok: true, data: { id: recorded.assessment.id } };
  } catch (error) {
    return fail(error, "Не удалось записать проверку");
  }
}
