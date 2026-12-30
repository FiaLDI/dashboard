import {
  addCalendarDays,
  calendarDate,
  compareCalendarDates,
  formatCalendarDate,
  isCalendarDateInRange,
  mondayBasedWeekday,
  parseCalendarDate,
  type CalendarDate,
} from "./calendar-date";

export type DateRange = {
  from: CalendarDate;
  to: CalendarDate;
};

export type YearMonth = {
  year: number;
  month: number;
};

export type CalendarWeek = {
  start: CalendarDate;
  end: CalendarDate;
  dates: CalendarDate[];
};

export function dateRange(from: CalendarDate, to: CalendarDate): DateRange {
  const start = calendarDate(from);
  const end = calendarDate(to);
  if (compareCalendarDates(start, end) > 0) {
    throw new Error(`Начало периода позже конца: ${start} > ${end}`);
  }
  return { from: start, to: end };
}

export function datesInRange(from: CalendarDate, to: CalendarDate): CalendarDate[] {
  const range = dateRange(from, to);
  const dates: CalendarDate[] = [];
  let current = range.from;
  while (compareCalendarDates(current, range.to) <= 0) {
    dates.push(current);
    current = addCalendarDays(current, 1);
  }
  return dates;
}

export function yearMonthOf(value: CalendarDate): YearMonth {
  const { year, month } = parseCalendarDate(value);
  return { year, month };
}

export function monthStart(year: number, month: number): CalendarDate {
  return formatCalendarDate({ year, month, day: 1 });
}

export function monthEnd(year: number, month: number): CalendarDate {
  const nextMonth =
    month === 12 ? monthStart(year + 1, 1) : monthStart(year, month + 1);
  return addCalendarDays(nextMonth, -1);
}

export function monthRange(year: number, month: number): DateRange {
  return dateRange(monthStart(year, month), monthEnd(year, month));
}

export function monthsInRange(from: CalendarDate, to: CalendarDate): YearMonth[] {
  const range = dateRange(from, to);
  const months: YearMonth[] = [];
  let current = yearMonthOf(range.from);
  const last = yearMonthOf(range.to);
  while (
    current.year < last.year ||
    (current.year === last.year && current.month <= last.month)
  ) {
    months.push(current);
    current =
      current.month === 12
        ? { year: current.year + 1, month: 1 }
        : { year: current.year, month: current.month + 1 };
  }
  return months;
}

/** Неделя начинается в понедельник. */
export function weekStart(value: CalendarDate): CalendarDate {
  return addCalendarDays(calendarDate(value), -mondayBasedWeekday(value));
}

export function weekEnd(value: CalendarDate): CalendarDate {
  return addCalendarDays(weekStart(value), 6);
}

export function weekContaining(value: CalendarDate): CalendarWeek {
  const start = weekStart(value);
  const dates = datesInRange(start, addCalendarDays(start, 6));
  const end = dates[6];
  if (end === undefined) {
    throw new Error(`Не удалось построить неделю для ${value}`);
  }
  return { start, end, dates };
}

export function weekRange(value: CalendarDate): DateRange {
  const week = weekContaining(value);
  return dateRange(week.start, week.end);
}

/**
 * Уникальные недели, пересекающие период. Неделя на границе месяцев
 * встречается один раз и задаётся понедельником.
 */
export function weeksInRange(from: CalendarDate, to: CalendarDate): CalendarWeek[] {
  const range = dateRange(from, to);
  const weeks: CalendarWeek[] = [];
  let monday = weekStart(range.from);
  const lastMonday = weekStart(range.to);
  while (compareCalendarDates(monday, lastMonday) <= 0) {
    weeks.push(weekContaining(monday));
    monday = addCalendarDays(monday, 7);
  }
  return weeks;
}

export function isDateInMonth(
  value: CalendarDate,
  year: number,
  month: number,
): boolean {
  const parts = yearMonthOf(value);
  return parts.year === year && parts.month === month;
}

export function isDateInWeek(value: CalendarDate, week: CalendarWeek): boolean {
  return isCalendarDateInRange(value, week.start, week.end);
}
