import {
  calendarDate,
  compareCalendarDates,
  isCalendarDateInRange,
} from "../../domain/calendar-date";
import { UniqueConflictError, ValidationError } from "../../domain/errors";
import { DEFAULT_PLAN } from "../../domain/plan";
import type { Plan } from "../../domain/plan";
import type { PlanDay } from "../../domain/plan-day";
import type { TrackerPorts } from "./tracker-ports";

export async function ensurePlan(ports: TrackerPorts): Promise<Plan> {
  const existing = await ports.plans.findFirst();
  if (existing) {
    if (compareCalendarDates(existing.endsOn, DEFAULT_PLAN.endsOn) < 0) {
      return ports.plans.updatePeriod(existing.id, {
        endsOn: DEFAULT_PLAN.endsOn,
        totalBudgetMinutes: DEFAULT_PLAN.totalBudgetMinutes,
      });
    }
    return existing;
  }
  return ports.plans.create({
    startsOn: DEFAULT_PLAN.startsOn,
    endsOn: DEFAULT_PLAN.endsOn,
    timeZone: DEFAULT_PLAN.timeZone,
    startGrade: DEFAULT_PLAN.startGrade,
    targetGrade: DEFAULT_PLAN.targetGrade,
    totalBudgetMinutes: DEFAULT_PLAN.totalBudgetMinutes,
  });
}

export async function ensurePlanDay(
  ports: TrackerPorts,
  plannedOn: string,
): Promise<{ plan: Plan; day: PlanDay }> {
  const date = calendarDate(plannedOn);
  const plan = await ensurePlan(ports);
  if (!isCalendarDateInRange(date, plan.startsOn, plan.endsOn)) {
    throw new ValidationError(
      `Дата задачи должна быть в периоде плана ${plan.startsOn}…${plan.endsOn}`,
    );
  }
  const existing = await ports.planDays.findByPlanAndDate(plan.id, date);
  if (existing) {
    return { plan, day: existing };
  }
  try {
    const day = await ports.planDays.create({ planId: plan.id, date });
    return { plan, day };
  } catch (error) {
    if (error instanceof UniqueConflictError) {
      const raced = await ports.planDays.findByPlanAndDate(plan.id, date);
      if (raced) {
        return { plan, day: raced };
      }
    }
    throw error;
  }
}
