import type { CalendarDate } from "../domain/calendar-date";
import type { PlanDayId, PlanId } from "../domain/ids";
import type { PlanDay } from "../domain/plan-day";

export type CreatePlanDayInput = {
  planId: PlanId;
  date: CalendarDate;
};

export interface PlanDayRepository {
  create(input: CreatePlanDayInput): Promise<PlanDay>;
  findById(id: PlanDayId): Promise<PlanDay | null>;
  findByPlanAndDate(planId: PlanId, date: CalendarDate): Promise<PlanDay | null>;
  listByPlan(planId: PlanId): Promise<PlanDay[]>;
}
