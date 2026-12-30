import { budgetShare, type BudgetShare } from "../../domain/budget";
import {
  addCalendarDays,
  mondayBasedWeekday,
  parseCalendarDate,
  type CalendarDate,
} from "../../domain/calendar-date";
import { GRADE_LABELS } from "../../domain/grade";
import { formatHoursMinutes } from "../../domain/minutes";
import {
  factMinutesInRange,
  factMinutesOnDate,
  plannedMinutesInRange,
  plannedMinutesOnDate,
} from "../../domain/plan-fact";
import { DEFAULT_PLAN, type Plan } from "../../domain/plan";
import type { PlanDay } from "../../domain/plan-day";
import {
  datesInRange,
  monthEnd,
  monthStart,
  weekContaining,
  yearMonthOf,
} from "../../domain/period";
import { currentSkillScore } from "../../domain/skill-score";
import type { Skill } from "../../domain/skill";
import type { TaskSummary } from "../../port/task-repository";
import type { Worklog } from "../../domain/worklog";
import { DEMO_DATE } from "../../domain/demo";
import { ordinaryInterfaceDate, todayInTimeZone } from "../../domain/clock";
import type { Clock } from "../../port/clock";
import { demoPresent, findPlan } from "./screen-read";
import { listTasksForPlanDay, type ListedTask } from "./list-tasks";
import { resolveSelectedDate } from "./resolve-selected-date";
import type { TrackerPorts } from "./tracker-ports";

export const WEEKDAY_LABELS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] as const;

export const MONTH_LABELS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
] as const;

export function formatPeriodLabel(
  startsOn: CalendarDate,
  endsOn: CalendarDate,
): string {
  const startMonth = MONTH_LABELS[Number(startsOn.slice(5, 7)) - 1] ?? "";
  const endMonth = (MONTH_LABELS[Number(endsOn.slice(5, 7)) - 1] ?? "").toLowerCase();
  const startYear = startsOn.slice(0, 4);
  const endYear = endsOn.slice(0, 4);
  if (startYear === endYear) {
    return `${startMonth} — ${endMonth} ${startYear}`;
  }
  return `${startMonth} ${startYear} — ${endMonth} ${endYear}`;
}

export const SKILL_COLORS = [
  "#e87c28",
  "#7665da",
  "#347ec8",
  "#119f86",
  "#4971de",
  "#bc568f",
  "#b78520",
  "#65788e",
] as const;

export const SKILL_ICONS = [
  "queue",
  "skills",
  "db",
  "net",
  "box",
  "pulse",
  "stats",
  "book",
] as const;

export type BoardDay = {
  date: CalendarDate;
  weekday: string;
  dayNumber: number;
  inPeriod: boolean;
  selected: boolean;
  hasTasks: boolean;
  doneCount: number;
  taskCount: number;
  planMinutes: number;
  factMinutes: number;
};

export type BoardSkill = {
  id: string;
  name: string;
  currentScore: number;
  targetScore: number;
  color: string;
  icon: (typeof SKILL_ICONS)[number];
};

export type BoardAssessment = {
  id: string;
  assessedOn: CalendarDate;
  prompt: string;
};

export type BoardSnapshot = {
  plan: Plan | null;
  periodStartsOn: CalendarDate;
  periodEndsOn: CalendarDate;
  selectedDate: CalendarDate;
  selectedDateLabel: string;
  startGradeLabel: string;
  targetGradeLabel: string;
  periodLabel: string;
  budget: BudgetShare;
  budgetSpentLabel: string;
  budgetTotalLabel: string;
  week: BoardDay[];
  weekTitle: string;
  weekPlanMinutes: number;
  weekFactMinutes: number;
  weekPlanLabel: string;
  weekFactLabel: string;
  monthDays: BoardDay[];
  monthPad: number;
  monthLabel: string;
  canGoPrevMonth: boolean;
  canGoNextMonth: boolean;
  prevMonthDate: CalendarDate | null;
  nextMonthDate: CalendarDate | null;
  dayTasks: ListedTask[];
  dayDoneCount: number;
  dayTaskCount: number;
  dayPlanMinutes: number;
  dayFactMinutes: number;
  dayPlanLabel: string;
  dayFactLabel: string;
  skills: BoardSkill[];
  nearestAssessment: BoardAssessment | null;
  listedSkills: Array<{ id: string; name: string }>;
  taskCount: number;
};

const WEEKDAYS_LONG = [
  "понедельник",
  "вторник",
  "среда",
  "четверг",
  "пятница",
  "суббота",
  "воскресенье",
] as const;

const MONTHS_GENITIVE = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
] as const;

const MONTHS_SHORT = [
  "янв.",
  "февр.",
  "мар.",
  "апр.",
  "мая",
  "июн.",
  "июл.",
  "авг.",
  "сент.",
  "окт.",
  "нояб.",
  "дек.",
] as const;

export function formatLongDate(value: CalendarDate): string {
  const { year, month, day } = parseCalendarDate(value);
  const weekday = WEEKDAYS_LONG[mondayBasedWeekday(value)] ?? "";
  const monthLabel = MONTHS_GENITIVE[month - 1] ?? "";
  const label = `${weekday}, ${day} ${monthLabel} ${year} г.`;
  return label.replace(/^./, (letter) => letter.toUpperCase());
}

function formatDayMonth(value: CalendarDate, withMonth: boolean): string {
  const { month, day } = parseCalendarDate(value);
  if (!withMonth) {
    return String(day);
  }
  return `${day} ${MONTHS_SHORT[month - 1] ?? ""}`.trim();
}

export function formatWeekTitle(start: CalendarDate, end: CalendarDate): string {
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return `${formatDayMonth(start, !sameMonth)}–${formatDayMonth(end, true)}`;
}

function inPeriod(
  date: CalendarDate,
  startsOn: CalendarDate,
  endsOn: CalendarDate,
): boolean {
  return date >= startsOn && date <= endsOn;
}

function tasksOnPlanDay(
  tasks: readonly TaskSummary[],
  days: readonly PlanDay[],
  date: CalendarDate,
): TaskSummary[] {
  const day = days.find((item) => item.date === date);
  if (!day) {
    return [];
  }
  return tasks.filter((task) => task.planDayId === day.id);
}

function boardDay(
  date: CalendarDate,
  selectedDate: CalendarDate,
  startsOn: CalendarDate,
  endsOn: CalendarDate,
  tasks: readonly TaskSummary[],
  days: readonly PlanDay[],
  worklogs: readonly Worklog[],
): BoardDay {
  const dayTasks = tasksOnPlanDay(tasks, days, date);
  return {
    date,
    weekday: WEEKDAY_LABELS[mondayBasedWeekday(date)] ?? "",
    dayNumber: Number(date.slice(8, 10)),
    inPeriod: inPeriod(date, startsOn, endsOn),
    selected: date === selectedDate,
    hasTasks: dayTasks.length > 0,
    doneCount: dayTasks.filter((task) => task.status === "done").length,
    taskCount: dayTasks.length,
    planMinutes: plannedMinutesOnDate(date, tasks, days),
    factMinutes: factMinutesOnDate(date, worklogs),
  };
}

function nearestAssessment(
  selectedDate: CalendarDate,
  assessments: Array<{ id: string; assessedOn: CalendarDate; prompt: string }>,
): BoardAssessment | null {
  if (assessments.length === 0) {
    return null;
  }
  const upcoming = assessments
    .filter((item) => item.assessedOn >= selectedDate)
    .sort((left, right) => left.assessedOn.localeCompare(right.assessedOn));
  const chosen =
    upcoming[0] ??
    [...assessments].sort((left, right) =>
      right.assessedOn.localeCompare(left.assessedOn),
    )[0];
  if (!chosen) {
    return null;
  }
  return {
    id: chosen.id,
    assessedOn: chosen.assessedOn,
    prompt: chosen.prompt,
  };
}

function boardSkills(
  skills: readonly Skill[],
  assessments: Parameters<typeof currentSkillScore>[1],
  results: Parameters<typeof currentSkillScore>[2],
): BoardSkill[] {
  return skills.slice(0, 5).map((skill, index) => ({
    id: skill.id,
    name: skill.name,
    currentScore: currentSkillScore(skill, assessments, results),
    targetScore: skill.targetScore,
    color: SKILL_COLORS[index] ?? "#087968",
    icon: SKILL_ICONS[index] ?? "skills",
  }));
}

function monthShift(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export async function loadBoard(
  ports: TrackerPorts,
  requestedDate?: string,
  clock?: Clock,
  scope: "calendar" | "overview" = "overview",
): Promise<BoardSnapshot> {
  const storedPlan = await findPlan(ports);
  const plan = storedPlan ?? {
    id: "",
    startsOn: DEFAULT_PLAN.startsOn,
    endsOn: DEFAULT_PLAN.endsOn,
    timeZone: DEFAULT_PLAN.timeZone,
    startGrade: DEFAULT_PLAN.startGrade,
    targetGrade: DEFAULT_PLAN.targetGrade,
    totalBudgetMinutes: DEFAULT_PLAN.totalBudgetMinutes,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  };
  const demo = await demoPresent(ports);
  const today = clock
    ? todayInTimeZone(plan.timeZone, clock.now())
    : plan.startsOn;
  const fallback = demo
    ? DEMO_DATE
    : ordinaryInterfaceDate(today, plan.startsOn, plan.endsOn);
  const selectedDate = resolveSelectedDate(
    requestedDate,
    plan.startsOn,
    plan.endsOn,
    fallback,
  );
  const [days, tasks, worklogs, skills] = storedPlan
    ? await Promise.all([
        ports.planDays.listByPlan(storedPlan.id),
        ports.tasks.listSummaries(),
        ports.worklogs.list(),
        ports.skills.listByPlan(storedPlan.id),
      ])
    : [[], [], [], []];
  const assessments =
    scope === "overview" ? await ports.assessments.list() : [];
  const results =
    scope === "overview" ? await ports.assessments.listAllResults() : [];
  const selectedDay = days.find((day) => day.date === selectedDate);
  const dayTasks = selectedDay
    ? await listTasksForPlanDay(
        ports,
        selectedDay.id,
        selectedDate,
        skills,
        worklogs,
      )
    : [];

  const week = weekContaining(selectedDate);
  const weekDays = week.dates.map((date) =>
    boardDay(
      date,
      selectedDate,
      plan.startsOn,
      plan.endsOn,
      tasks,
      days,
      worklogs,
    ),
  );

  const { year, month } = yearMonthOf(selectedDate);
  const monthFrom = monthStart(year, month);
  const monthTo = monthEnd(year, month);
  const monthDays = datesInRange(monthFrom, monthTo).map((date) =>
    boardDay(
      date,
      selectedDate,
      plan.startsOn,
      plan.endsOn,
      tasks,
      days,
      worklogs,
    ),
  );

  const spent = factMinutesInRange(plan.startsOn, plan.endsOn, worklogs);
  const budget = budgetShare(spent, plan.totalBudgetMinutes);
  const prev = monthShift(year, month, -1);
  const next = monthShift(year, month, 1);
  const prevStart = monthStart(prev.year, prev.month);
  const nextStart = monthStart(next.year, next.month);
  const periodStartMonth = plan.startsOn.slice(0, 7);
  const periodEndMonth = plan.endsOn.slice(0, 7);
  const canGoPrevMonth = prevStart.slice(0, 7) >= periodStartMonth;
  const canGoNextMonth = nextStart.slice(0, 7) <= periodEndMonth;
  const weekPlanMinutes = plannedMinutesInRange(week.start, week.end, tasks, days);
  const weekFactMinutes = factMinutesInRange(week.start, week.end, worklogs);
  const dayPlanMinutes = plannedMinutesOnDate(selectedDate, tasks, days);
  const dayFactMinutes = factMinutesOnDate(selectedDate, worklogs);

  return {
    plan: storedPlan,
    periodStartsOn: plan.startsOn,
    periodEndsOn: plan.endsOn,
    selectedDate,
    selectedDateLabel: formatLongDate(selectedDate),
    startGradeLabel: GRADE_LABELS[plan.startGrade],
    targetGradeLabel: GRADE_LABELS[plan.targetGrade],
    periodLabel: formatPeriodLabel(plan.startsOn, plan.endsOn),
    budget,
    budgetSpentLabel: formatHoursMinutes(budget.spentMinutes),
    budgetTotalLabel: formatHoursMinutes(budget.budgetMinutes),
    week: weekDays,
    weekTitle: formatWeekTitle(week.start, week.end),
    weekPlanMinutes,
    weekFactMinutes,
    weekPlanLabel: formatHoursMinutes(weekPlanMinutes),
    weekFactLabel: formatHoursMinutes(weekFactMinutes),
    monthDays,
    monthPad: mondayBasedWeekday(monthFrom),
    monthLabel: `${MONTH_LABELS[month - 1] ?? ""} ${year}`,
    canGoPrevMonth,
    canGoNextMonth,
    prevMonthDate: canGoPrevMonth
      ? resolveSelectedDate(prevStart, plan.startsOn, plan.endsOn)
      : null,
    nextMonthDate: canGoNextMonth
      ? resolveSelectedDate(nextStart, plan.startsOn, plan.endsOn)
      : null,
    dayTasks,
    dayDoneCount: dayTasks.filter((task) => task.status === "done").length,
    dayTaskCount: dayTasks.length,
    dayPlanMinutes,
    dayFactMinutes,
    dayPlanLabel: formatHoursMinutes(dayPlanMinutes),
    dayFactLabel: formatHoursMinutes(dayFactMinutes),
    skills: boardSkills(skills, assessments, results),
    nearestAssessment: nearestAssessment(selectedDate, assessments),
    listedSkills: skills.map((skill) => ({ id: skill.id, name: skill.name })),
    taskCount: tasks.length,
  };
}

export function shiftSelectedDate(
  selectedDate: CalendarDate,
  days: number,
  periodStartsOn: CalendarDate,
  periodEndsOn: CalendarDate,
): CalendarDate {
  return resolveSelectedDate(
    addCalendarDays(selectedDate, days),
    periodStartsOn,
    periodEndsOn,
  );
}
