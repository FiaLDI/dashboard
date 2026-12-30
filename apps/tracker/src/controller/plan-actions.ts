"use server";

import { revalidatePath } from "next/cache";
import { changePlanGrade } from "../application/usecase/change-plan-grade";
import { saveMonthPlan } from "../application/usecase/save-month-plan";
import { saveSkillBudgets } from "../application/usecase/save-skill-budgets";
import { trackerPorts } from "../composition/tracker";
import { readInteger, readString } from "./parse-form";
import type { ControllerResult } from "./result";

function fail(error: unknown, fallback: string): ControllerResult<never> {
  const message =
    error instanceof Error && error.message.trim() !== ""
      ? error.message
      : fallback;
  return { ok: false, message };
}

function refreshPlan() {
  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/skills");
  revalidatePath("/analytics");
}

export async function submitSaveMonthPlan(
  form: FormData,
): Promise<ControllerResult<{ year: number; month: number }>> {
  try {
    const saved = await saveMonthPlan(trackerPorts(), {
      year: readInteger(form, "year"),
      month: readInteger(form, "month"),
      topic: readString(form, "topic"),
      hours: readInteger(form, "hours"),
      minutes: readInteger(form, "minutes"),
    });
    refreshPlan();
    return { ok: true, data: { year: saved.year, month: saved.month } };
  } catch (error) {
    return fail(error, "Не удалось сохранить месяц плана");
  }
}

export async function submitSaveSkillBudgets(
  form: FormData,
): Promise<ControllerResult<{ count: number }>> {
  try {
    const skillIds = form
      .getAll("skillId")
      .filter((value): value is string => typeof value === "string");
    const drafts = skillIds.map((skillId, index) => ({
      skillId,
      hours: Number(String(form.getAll("hours")[index] ?? "")),
      minutes: Number(String(form.getAll("minutes")[index] ?? "")),
    }));
    const saved = await saveSkillBudgets(trackerPorts(), drafts);
    refreshPlan();
    return { ok: true, data: { count: saved.length } };
  } catch (error) {
    return fail(error, "Не удалось сохранить бюджеты навыков");
  }
}

export async function submitChangePlanGrade(
  form: FormData,
): Promise<ControllerResult<{ startGrade: string; targetGrade: string }>> {
  try {
    const plan = await changePlanGrade(trackerPorts(), {
      startGrade: readString(form, "startGrade"),
      targetGrade: readString(form, "targetGrade"),
    });
    refreshPlan();
    return {
      ok: true,
      data: { startGrade: plan.startGrade, targetGrade: plan.targetGrade },
    };
  } catch (error) {
    return fail(error, "Не удалось изменить грейд");
  }
}
