import type { CalendarDate } from "./calendar-date";
import type { PlanDayId, PlanId } from "./ids";

export type PlanDay = {
  id: PlanDayId;
  planId: PlanId;
  date: CalendarDate;
};
