import type { CalendarDate } from "./calendar-date";
import type { Grade } from "./grade";
import type { PlanId, PlanMonthBudgetId } from "./ids";

/** Минимальный план до обычного seed: период и пояс, без демо-задач. */
export const DEFAULT_PLAN = {
  startsOn: "2027-01-01" as CalendarDate,
  endsOn: "2027-08-31" as CalendarDate,
  timeZone: "Europe/Moscow",
  startGrade: "middle" as Grade,
  targetGrade: "middle_plus" as Grade,
  totalBudgetMinutes: 13650,
} as const;

/** Месячные часы. Темы пользователь вводит сам. */
export const DEFAULT_MONTH_BUDGETS = [
  { year: 2027, month: 1, budgetMinutes: 26 * 60 },
  { year: 2027, month: 2, budgetMinutes: 26 * 60 },
  { year: 2027, month: 3, budgetMinutes: 32 * 60 + 30 },
  { year: 2027, month: 4, budgetMinutes: 26 * 60 },
  { year: 2027, month: 5, budgetMinutes: 32 * 60 + 30 },
  { year: 2027, month: 6, budgetMinutes: 26 * 60 },
  { year: 2027, month: 7, budgetMinutes: 26 * 60 },
  { year: 2027, month: 8, budgetMinutes: 32 * 60 + 30 },
] as const;

export type Plan = {
  id: PlanId;
  startsOn: CalendarDate;
  endsOn: CalendarDate;
  timeZone: string;
  startGrade: Grade;
  targetGrade: Grade;
  totalBudgetMinutes: number;
  createdAt: Date;
  updatedAt: Date;
};

export type PlanMonthBudget = {
  id: PlanMonthBudgetId;
  planId: PlanId;
  year: number;
  month: number;
  topic: string;
  budgetMinutes: number;
};
