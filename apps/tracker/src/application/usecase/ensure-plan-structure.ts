import { UniqueConflictError } from "../../domain/errors";
import { DEFAULT_MONTH_BUDGETS, type Plan } from "../../domain/plan";
import { datesInRange } from "../../domain/period";
import { DEFAULT_SKILLS } from "../../domain/skill";
import { ensurePlan } from "./ensure-plan-day";
import type { TrackerPorts } from "./tracker-ports";

/**
 * Достраивает месячные бюджеты и навыки из core.md, если их ещё нет.
 * Темы месяцев, учебные задачи и вопросы проверок не создаёт.
 * Существующие задачи и worklog не трогает.
 */
export async function ensurePlanStructure(ports: TrackerPorts): Promise<Plan> {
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
  if (skills.length === 0) {
    for (const skill of DEFAULT_SKILLS) {
      await ports.skills.create({
        planId: plan.id,
        name: skill.name,
        startScore: skill.startScore,
        targetScore: skill.targetScore,
        budgetMinutes: skill.budgetMinutes,
      });
    }
  }

  const existingDays = new Set(
    (await ports.planDays.listByPlan(plan.id)).map((day) => day.date),
  );
  for (const date of datesInRange(plan.startsOn, plan.endsOn)) {
    if (existingDays.has(date)) {
      continue;
    }
    try {
      await ports.planDays.create({ planId: plan.id, date });
    } catch (error) {
      if (!(error instanceof UniqueConflictError)) {
        throw error;
      }
    }
  }

  return plan;
}
