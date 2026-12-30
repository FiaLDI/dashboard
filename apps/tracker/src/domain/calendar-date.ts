/** Calendar date `YYYY-MM-DD`. Plan and work dates use this, never a timestamp. */
export type CalendarDate = string;

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isCalendarDate(value: string): value is CalendarDate {
  if (!CALENDAR_DATE.test(value)) {
    return false;
  }
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function calendarDate(value: string): CalendarDate {
  if (!isCalendarDate(value)) {
    throw new Error(`Некорректная календарная дата: ${value}`);
  }
  return value;
}

export type CalendarDateParts = {
  year: number;
  month: number;
  day: number;
};

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function parseCalendarDate(value: CalendarDate): CalendarDateParts {
  const date = calendarDate(value);
  return {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
    day: Number(date.slice(8, 10)),
  };
}

export function formatCalendarDate(parts: CalendarDateParts): CalendarDate {
  return calendarDate(`${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`);
}

/** UTC-полдень, чтобы сдвиг календарной даты не зависел от пояса процесса. */
export function calendarDateUtcMs(value: CalendarDate): number {
  const { year, month, day } = parseCalendarDate(value);
  return Date.UTC(year, month - 1, day, 12, 0, 0);
}

export function addCalendarDays(value: CalendarDate, days: number): CalendarDate {
  if (!Number.isInteger(days)) {
    throw new Error(`Сдвиг даты должен быть целым числом дней: ${days}`);
  }
  const utc = new Date(calendarDateUtcMs(value) + days * 86_400_000);
  return formatCalendarDate({
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  });
}

/** Понедельник = 0 … воскресенье = 6. */
export function mondayBasedWeekday(value: CalendarDate): number {
  const utcDay = new Date(calendarDateUtcMs(value)).getUTCDay();
  return (utcDay + 6) % 7;
}

export function compareCalendarDates(left: CalendarDate, right: CalendarDate): number {
  const a = calendarDate(left);
  const b = calendarDate(right);
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

export function clampCalendarDate(
  value: CalendarDate,
  from: CalendarDate,
  to: CalendarDate,
): CalendarDate {
  const date = calendarDate(value);
  const start = calendarDate(from);
  const end = calendarDate(to);
  if (start > end) {
    throw new Error(`Начало периода позже конца: ${start} > ${end}`);
  }
  if (date < start) {
    return start;
  }
  if (date > end) {
    return end;
  }
  return date;
}

export function isCalendarDateInRange(
  value: CalendarDate,
  from: CalendarDate,
  to: CalendarDate,
): boolean {
  const date = calendarDate(value);
  const start = calendarDate(from);
  const end = calendarDate(to);
  if (start > end) {
    throw new Error(`Начало периода позже конца: ${start} > ${end}`);
  }
  return date >= start && date <= end;
}
