import type { Clock } from "../../port/clock";
import { loadBoard } from "./load-board";
import type { CalendarScreen } from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

export async function getCalendarScreen(
  ports: TrackerPorts,
  requestedDate?: string,
  clock?: Clock,
): Promise<CalendarScreen> {
  const board = await loadBoard(ports, requestedDate, clock, "calendar");
  return {
    status: board.taskCount > 0 ? "ready" : "empty",
    title: "Календарь",
    subtitle: board.selectedDateLabel,
    emptyCalendar: "В календаре пока нет задач",
    emptyDay: "Задач нет",
    selectedDate: board.selectedDate,
    periodStartsOn: board.periodStartsOn,
    periodEndsOn: board.periodEndsOn,
    week: board.week,
    weekTitle: board.weekTitle,
    monthDays: board.monthDays,
    monthPad: board.monthPad,
    monthLabel: board.monthLabel,
    canGoPrevMonth: board.canGoPrevMonth,
    canGoNextMonth: board.canGoNextMonth,
    prevMonthDate: board.prevMonthDate,
    nextMonthDate: board.nextMonthDate,
    dayTasks: board.dayTasks,
    dayDoneCount: board.dayDoneCount,
    dayTaskCount: board.dayTaskCount,
    dayPlanLabel: board.dayPlanLabel,
    dayFactLabel: board.dayFactLabel,
    listedSkills: board.listedSkills,
  };
}
