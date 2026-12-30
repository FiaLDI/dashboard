import type { Plan, PlanMonthBudget } from "../domain/plan";
import type { PlanId } from "../domain/ids";
import type { CalendarDate } from "../domain/calendar-date";
import type { Grade } from "../domain/grade";

export type CreatePlanInput = {
  startsOn: CalendarDate;
  endsOn: CalendarDate;
  timeZone?: string;
  startGrade: Grade;
  targetGrade: Grade;
  totalBudgetMinutes: number;
};

export type SaveMonthBudgetInput = {
  planId: PlanId;
  year: number;
  month: number;
  topic?: string;
  budgetMinutes: number;
};

export type UpdatePlanGradesInput = {
  startGrade: Grade;
  targetGrade: Grade;
};

export type UpdatePlanPeriodInput = {
  endsOn: CalendarDate;
  totalBudgetMinutes: number;
};

export interface PlanRepository {
  create(input: CreatePlanInput): Promise<Plan>;
  findById(id: PlanId): Promise<Plan | null>;
  findFirst(): Promise<Plan | null>;
  updateGrades(id: PlanId, input: UpdatePlanGradesInput): Promise<Plan>;
  updatePeriod(id: PlanId, input: UpdatePlanPeriodInput): Promise<Plan>;
  saveMonthBudget(input: SaveMonthBudgetInput): Promise<PlanMonthBudget>;
  listMonthBudgets(planId: PlanId): Promise<PlanMonthBudget[]>;
}
