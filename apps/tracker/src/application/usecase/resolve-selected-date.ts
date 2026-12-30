import {
  calendarDate,
  clampCalendarDate,
  isCalendarDate,
  type CalendarDate,
} from "../../domain/calendar-date";
import { DEFAULT_PLAN } from "../../domain/plan";

export function resolveSelectedDate(
  requested: string | undefined,
  periodStartsOn: CalendarDate,
  periodEndsOn: CalendarDate,
  fallback: CalendarDate = DEFAULT_PLAN.startsOn,
): CalendarDate {
  const candidate =
    requested && isCalendarDate(requested) ? calendarDate(requested) : fallback;
  return clampCalendarDate(candidate, periodStartsOn, periodEndsOn);
}
