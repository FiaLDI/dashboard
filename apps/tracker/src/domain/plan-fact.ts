import type { CalendarDate } from "./calendar-date";
import { calendarDate, isCalendarDateInRange } from "./calendar-date";
import type { PlanDayId, SkillId, TaskId } from "./ids";
import { sumMinutes } from "./minutes";
import type { PlanDay } from "./plan-day";
import type { Task } from "./task";
import type { Worklog } from "./worklog";

export type PlanFactTask = Pick<Task, "id" | "planDayId" | "estimateMinutes" | "primarySkillId">;
export type PlanFactDay = Pick<PlanDay, "id" | "date">;
export type PlanFactWorklog = Pick<Worklog, "taskId" | "workedOn" | "minutes">;

function planDayDates(planDays: readonly PlanFactDay[]): Map<PlanDayId, CalendarDate> {
  const dates = new Map<PlanDayId, CalendarDate>();
  for (const planDay of planDays) {
    dates.set(planDay.id, calendarDate(planDay.date));
  }
  return dates;
}

function taskById(tasks: readonly PlanFactTask[]): Map<TaskId, PlanFactTask> {
  const map = new Map<TaskId, PlanFactTask>();
  for (const task of tasks) {
    map.set(task.id, task);
  }
  return map;
}

/** Дата плана задачи — дата её PlanDay, не дата worklog. */
export function plannedDateOfTask(
  task: PlanFactTask,
  planDays: readonly PlanFactDay[],
): CalendarDate | null {
  return planDayDates(planDays).get(task.planDayId) ?? null;
}

export function plannedMinutesOnDate(
  date: CalendarDate,
  tasks: readonly PlanFactTask[],
  planDays: readonly PlanFactDay[],
): number {
  return plannedMinutesInRange(date, date, tasks, planDays);
}

export function plannedMinutesInRange(
  from: CalendarDate,
  to: CalendarDate,
  tasks: readonly PlanFactTask[],
  planDays: readonly PlanFactDay[],
  skillId?: SkillId,
): number {
  const dates = planDayDates(planDays);
  const minutes: number[] = [];
  for (const task of tasks) {
    if (skillId !== undefined && task.primarySkillId !== skillId) {
      continue;
    }
    const plannedOn = dates.get(task.planDayId);
    if (plannedOn === undefined) {
      continue;
    }
    if (isCalendarDateInRange(plannedOn, from, to)) {
      minutes.push(task.estimateMinutes);
    }
  }
  return sumMinutes(minutes);
}

/** Факт считается по дате записи worklog, а не по текущему дню задачи. */
export function factMinutesOnDate(
  date: CalendarDate,
  worklogs: readonly PlanFactWorklog[],
): number {
  return factMinutesInRange(date, date, worklogs);
}

export function factMinutesInRange(
  from: CalendarDate,
  to: CalendarDate,
  worklogs: readonly PlanFactWorklog[],
  tasks?: readonly PlanFactTask[],
  skillId?: SkillId,
): number {
  const tasksById = tasks === undefined ? null : taskById(tasks);
  const minutes: number[] = [];
  for (const worklog of worklogs) {
    if (!isCalendarDateInRange(calendarDate(worklog.workedOn), from, to)) {
      continue;
    }
    if (skillId !== undefined) {
      if (tasksById === null) {
        throw new Error("Для факта по направлению нужны задачи");
      }
      const task = tasksById.get(worklog.taskId);
      if (task === undefined || task.primarySkillId !== skillId) {
        continue;
      }
    }
    minutes.push(worklog.minutes);
  }
  return sumMinutes(minutes);
}
