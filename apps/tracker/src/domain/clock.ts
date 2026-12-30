import {
  calendarDate,
  clampCalendarDate,
  type CalendarDate,
} from "./calendar-date";

/** Календарная дата «сегодня» в заданном поясе. */
export function todayInTimeZone(timeZone: string, now: Date): CalendarDate {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return calendarDate(formatted);
}

/**
 * Стартовая дата обычного режима: сегодня в поясе плана
 * или ближайшая граница периода.
 */
export function ordinaryInterfaceDate(
  today: CalendarDate,
  startsOn: CalendarDate,
  endsOn: CalendarDate,
): CalendarDate {
  return clampCalendarDate(today, startsOn, endsOn);
}
