import type { CalendarDate } from "./calendar-date";
import { calendarDate, isCalendarDateInRange } from "./calendar-date";
import type { PlanDayId } from "./ids";
import type { PlanDay } from "./plan-day";
import type { Task } from "./task";

export const NO_PLAN_LABEL = "Нет плана";

export type CompletionTask = Pick<Task, "planDayId" | "status" | "estimateMinutes">;
export type CompletionDay = Pick<PlanDay, "id" | "date">;

export type CompletionResult =
  | {
      status: "no_plan";
      label: typeof NO_PLAN_LABEL;
      completedMinutes: 0;
      plannedMinutes: 0;
    }
  | {
      status: "ok";
      completedMinutes: number;
      plannedMinutes: number;
      ratio: number;
      percent: number;
    };

function planDayDates(planDays: readonly CompletionDay[]): Map<PlanDayId, CalendarDate> {
  const dates = new Map<PlanDayId, CalendarDate>();
  for (const planDay of planDays) {
    dates.set(planDay.id, calendarDate(planDay.date));
  }
  return dates;
}

/**
 * Выполнение = плановые минуты выполненных задач / плановые минуты всех задач периода.
 * Период задаётся датой PlanDay. Нулевой знаменатель — «Нет плана».
 */
export function completionInRange(
  from: CalendarDate,
  to: CalendarDate,
  tasks: readonly CompletionTask[],
  planDays: readonly CompletionDay[],
): CompletionResult {
  const dates = planDayDates(planDays);
  let completedMinutes = 0;
  let plannedMinutes = 0;
  for (const task of tasks) {
    const plannedOn = dates.get(task.planDayId);
    if (plannedOn === undefined) {
      continue;
    }
    if (!isCalendarDateInRange(plannedOn, from, to)) {
      continue;
    }
    plannedMinutes += task.estimateMinutes;
    if (task.status === "done") {
      completedMinutes += task.estimateMinutes;
    }
  }
  if (plannedMinutes === 0) {
    return {
      status: "no_plan",
      label: NO_PLAN_LABEL,
      completedMinutes: 0,
      plannedMinutes: 0,
    };
  }
  const ratio = completedMinutes / plannedMinutes;
  return {
    status: "ok",
    completedMinutes,
    plannedMinutes,
    ratio,
    percent: ratio * 100,
  };
}
