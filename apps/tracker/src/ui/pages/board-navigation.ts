import {
  addCalendarDays,
  calendarDate,
  clampCalendarDate,
  isCalendarDate,
  type CalendarDate,
} from "../../domain/calendar-date";

export function selectBoardDate(
  requested: string,
  periodStartsOn: CalendarDate,
  periodEndsOn: CalendarDate,
): CalendarDate | null {
  if (!isCalendarDate(requested)) {
    return null;
  }
  return clampCalendarDate(
    calendarDate(requested),
    periodStartsOn,
    periodEndsOn,
  );
}

export function boardDateHref(path: "/" | "/calendar", date: CalendarDate): string {
  return `${path}?date=${date}`;
}

export function keyboardMoveTarget(
  plannedOn: CalendarDate,
  key: string,
  periodStartsOn: CalendarDate,
  periodEndsOn: CalendarDate,
): CalendarDate | null {
  let delta = 0;
  if (key === "ArrowRight" || key === "ArrowDown") {
    delta = 1;
  } else if (key === "ArrowLeft" || key === "ArrowUp") {
    delta = -1;
  } else {
    return null;
  }
  const next = clampCalendarDate(
    addCalendarDays(plannedOn, delta),
    periodStartsOn,
    periodEndsOn,
  );
  return next === plannedOn ? null : next;
}

export function planFactBarHeights(
  planMinutes: number,
  factMinutes: number,
  maxMinutes: number,
): { plan: number; fact: number; planMark: number } {
  const max = Math.max(1, maxMinutes);
  return {
    plan: (planMinutes / max) * 100,
    fact: (factMinutes / max) * 100,
    planMark: (planMinutes / max) * 100,
  };
}

export function chartMaxMinutes(
  days: ReadonlyArray<{ planMinutes: number; factMinutes: number }>,
): number {
  return Math.max(1, ...days.flatMap((day) => [day.planMinutes, day.factMinutes]));
}
