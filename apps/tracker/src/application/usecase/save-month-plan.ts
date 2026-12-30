import {
  assertBudgetSumMatches,
  budgetMinutesFromHoursAndMinutes,
} from "../../domain/budget";
import { ValidationError } from "../../domain/errors";
import type { PlanMonthBudget } from "../../domain/plan";
import { ensurePlanStructure } from "./ensure-plan-structure";
import type { TrackerPorts } from "./tracker-ports";

export type SaveMonthPlanCommand = {
  year: number;
  month: number;
  topic: string;
  hours: number;
  minutes: number;
};

export async function saveMonthPlan(
  ports: TrackerPorts,
  command: SaveMonthPlanCommand,
): Promise<PlanMonthBudget> {
  if (!Number.isInteger(command.year) || !Number.isInteger(command.month)) {
    throw new ValidationError("Месяц плана задаётся целыми годом и месяцем");
  }
  if (command.month < 1 || command.month > 12) {
    throw new ValidationError("Месяц должен быть от 1 до 12");
  }

  const plan = await ensurePlanStructure(ports);
  const budgetMinutes = budgetMinutesFromHoursAndMinutes(
    command.hours,
    command.minutes,
  );
  const months = await ports.plans.listMonthBudgets(plan.id);
  const next = months.map((item) =>
    item.year === command.year && item.month === command.month
      ? budgetMinutes
      : item.budgetMinutes,
  );
  if (
    !months.some(
      (item) => item.year === command.year && item.month === command.month,
    )
  ) {
    next.push(budgetMinutes);
  }
  assertBudgetSumMatches(next, plan.totalBudgetMinutes, "Месячные бюджеты");

  return ports.plans.saveMonthBudget({
    planId: plan.id,
    year: command.year,
    month: command.month,
    topic: command.topic.trim(),
    budgetMinutes,
  });
}
