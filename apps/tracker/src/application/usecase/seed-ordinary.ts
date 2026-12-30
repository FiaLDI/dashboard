import { DEFAULT_MONTH_BUDGETS, DEFAULT_PLAN, type Plan } from "../../domain/plan";
import { datesInRange } from "../../domain/period";
import { DEFAULT_SKILLS } from "../../domain/skill";
import { UniqueConflictError } from "../../domain/errors";
import { ensurePlan } from "./ensure-plan-day";
import type { TrackerPorts } from "./tracker-ports";

export type SeedOrdinaryResult = {
  plan: Plan;
  createdDays: number;
  existingDays: number;
};

/**
 * Обычный seed: план, месяцы, навыки и пустые дни без задач.
 * Повторный запуск не создаёт дубли и не удаляет задачи, worklog и PR.
 */
export async function seedOrdinary(ports: TrackerPorts): Promise<SeedOrdinaryResult> {
  const plan = await ensurePlan(ports);

  const months = await ports.plans.listMonthBudgets(plan.id);
  for (const month of DEFAULT_MONTH_BUDGETS) {
    const exists = months.some(
      (item) => item.year === month.year && item.month === month.month,
    );
    if (!exists) {
      await ports.plans.saveMonthBudget({
        planId: plan.id,
        year: month.year,
        month: month.month,
        topic: "",
        budgetMinutes: month.budgetMinutes,
      });
    }
  }

  const skills = await ports.skills.listByPlan(plan.id);
  for (const skill of DEFAULT_SKILLS) {
    const exists = skills.some((item) => item.name === skill.name);
    if (!exists) {
      await ports.skills.create({
        planId: plan.id,
        name: skill.name,
        startScore: skill.startScore,
        targetScore: skill.targetScore,
        budgetMinutes: skill.budgetMinutes,
      });
    }
  }

  let createdDays = 0;
  let existingDays = 0;
  const storedDays = new Set(
    (await ports.planDays.listByPlan(plan.id)).map((day) => day.date),
  );
  for (const date of datesInRange(plan.startsOn, plan.endsOn)) {
    if (storedDays.has(date)) {
      existingDays += 1;
      continue;
    }
    try {
      await ports.planDays.create({ planId: plan.id, date });
      createdDays += 1;
    } catch (error) {
      if (error instanceof UniqueConflictError) {
        existingDays += 1;
        continue;
      }
      throw error;
    }
  }

  return { plan, createdDays, existingDays };
}

export const ORDINARY_PLAN = DEFAULT_PLAN;
