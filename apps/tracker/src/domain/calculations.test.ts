import { describe, expect, it } from "vitest";
import { budgetShare } from "./budget";
import { calendarDate } from "./calendar-date";
import { completionInRange, NO_PLAN_LABEL } from "./completion";
import type { Assessment, AssessmentResult } from "./assessment";
import type { PlanDay } from "./plan-day";
import {
  factMinutesInRange,
  factMinutesOnDate,
  plannedMinutesInRange,
  plannedMinutesOnDate,
} from "./plan-fact";
import { formatHoursMinutes, sumMinutes } from "./minutes";
import {
  monthRange,
  weekContaining,
  weeksInRange,
} from "./period";
import { currentSkillScore } from "./skill-score";
import type { Skill } from "./skill";
import type { Task } from "./task";
import type { Worklog } from "./worklog";

const PLAN_ID = "plan-1";
const DAY_10 = "day-2027-03-10";
const DAY_11 = "day-2027-03-11";
const TASK_ID = "task-1";
const SKILL_ID = "skill-pg";

function planDay(id: string, date: string): PlanDay {
  return { id, planId: PLAN_ID, date: calendarDate(date) };
}

function task(overrides: Partial<Task> & Pick<Task, "id" | "planDayId">): Task {
  return {
    key: "DEV-001",
    title: "Задача",
    description: "",
    acceptanceCriteria: "",
    status: "planned",
    type: "practice",
    estimateMinutes: 90,
    primarySkillId: SKILL_ID,
    extraSkillIds: [],
    notes: "",
    result: "",
    createdAt: new Date("2027-03-01T00:00:00.000Z"),
    updatedAt: new Date("2027-03-01T00:00:00.000Z"),
    ...overrides,
  };
}

function worklog(
  overrides: Partial<Worklog> & Pick<Worklog, "id" | "workedOn" | "minutes">,
): Worklog {
  return {
    taskId: TASK_ID,
    comment: "",
    createdAt: new Date("2027-03-10T08:00:00.000Z"),
    updatedAt: new Date("2027-03-10T08:00:00.000Z"),
    ...overrides,
  };
}

describe("неделя и месяц по датам", () => {
  it("неделя начинается в понедельник", () => {
    const week = weekContaining(calendarDate("2027-03-10"));
    expect(week.start).toBe("2027-03-08");
    expect(week.end).toBe("2027-03-14");
    expect(week.dates).toEqual([
      "2027-03-08",
      "2027-03-09",
      "2027-03-10",
      "2027-03-11",
      "2027-03-12",
      "2027-03-13",
      "2027-03-14",
    ]);
  });

  it("неделя 29.03–04.04.2027 на границе месяцев одна и та же с обеих сторон", () => {
    const fromMarch = weekContaining(calendarDate("2027-03-31"));
    const fromApril = weekContaining(calendarDate("2027-04-01"));
    expect(fromMarch.start).toBe("2027-03-29");
    expect(fromMarch.end).toBe("2027-04-04");
    expect(fromApril).toEqual(fromMarch);
    expect(fromMarch.dates).toEqual([
      "2027-03-29",
      "2027-03-30",
      "2027-03-31",
      "2027-04-01",
      "2027-04-02",
      "2027-04-03",
      "2027-04-04",
    ]);
  });

  it("неделя на границе месяцев не дублируется в списке недель периода", () => {
    const weeks = weeksInRange(
      calendarDate("2027-03-01"),
      calendarDate("2027-04-30"),
    );
    const boundary = weeks.filter((week) => week.start === "2027-03-29");
    expect(boundary).toHaveLength(1);
    expect(boundary[0]?.end).toBe("2027-04-04");
    expect(weeks.map((week) => week.start)).toEqual([
      ...new Set(weeks.map((week) => week.start)),
    ]);
  });

  it("месяц считается по календарным датам, без дней соседнего месяца", () => {
    const march = monthRange(2027, 3);
    expect(march).toEqual({ from: "2027-03-01", to: "2027-03-31" });
    const april = monthRange(2027, 4);
    expect(april).toEqual({ from: "2027-04-01", to: "2027-04-30" });
  });
});

describe("план и факт", () => {
  it("факт 10 марта не переезжает вместе с переносом задачи на 11 марта", () => {
    const days = [planDay(DAY_10, "2027-03-10"), planDay(DAY_11, "2027-03-11")];
    const planned = task({ id: TASK_ID, planDayId: DAY_10, estimateMinutes: 90 });
    const logs = [
      worklog({
        id: "log-10",
        workedOn: calendarDate("2027-03-10"),
        minutes: 35,
      }),
    ];

    expect(plannedMinutesOnDate(calendarDate("2027-03-10"), [planned], days)).toBe(90);
    expect(factMinutesOnDate(calendarDate("2027-03-10"), logs)).toBe(35);

    const moved = { ...planned, planDayId: DAY_11 };
    expect(plannedMinutesOnDate(calendarDate("2027-03-10"), [moved], days)).toBe(0);
    expect(plannedMinutesOnDate(calendarDate("2027-03-11"), [moved], days)).toBe(90);
    expect(factMinutesOnDate(calendarDate("2027-03-10"), logs)).toBe(35);
    expect(factMinutesOnDate(calendarDate("2027-03-11"), logs)).toBe(0);
  });

  it("план недели на границе месяцев включает дни обоих месяцев, месяц — только свои даты", () => {
    const days = [
      planDay("day-2027-03-31", "2027-03-31"),
      planDay("day-2027-04-01", "2027-04-01"),
    ];
    const tasks = [
      task({ id: "task-march", planDayId: "day-2027-03-31", estimateMinutes: 40 }),
      task({ id: "task-april", planDayId: "day-2027-04-01", estimateMinutes: 50 }),
    ];
    const week = weekContaining(calendarDate("2027-03-31"));
    expect(plannedMinutesInRange(week.start, week.end, tasks, days)).toBe(90);
    expect(
      plannedMinutesInRange(
        monthRange(2027, 3).from,
        monthRange(2027, 3).to,
        tasks,
        days,
      ),
    ).toBe(40);
    expect(
      plannedMinutesInRange(
        monthRange(2027, 4).from,
        monthRange(2027, 4).to,
        tasks,
        days,
      ),
    ).toBe(50);
  });

  it("факт недели на границе месяцев суммирует записи по дате worklog", () => {
    const logs = [
      worklog({
        id: "log-march",
        workedOn: calendarDate("2027-03-31"),
        minutes: 20,
      }),
      worklog({
        id: "log-april",
        workedOn: calendarDate("2027-04-01"),
        minutes: 25,
      }),
    ];
    const week = weekContaining(calendarDate("2027-04-01"));
    expect(factMinutesInRange(week.start, week.end, logs)).toBe(45);
    expect(
      factMinutesInRange(monthRange(2027, 3).from, monthRange(2027, 3).to, logs),
    ).toBe(20);
    expect(
      factMinutesInRange(monthRange(2027, 4).from, monthRange(2027, 4).to, logs),
    ).toBe(25);
  });
});

describe("минуты, бюджет, выполнение, балл навыка", () => {
  it("суммирует минуты и форматирует часы и минуты", () => {
    expect(sumMinutes([35, 55])).toBe(90);
    expect(formatHoursMinutes(0)).toBe("0 ч");
    expect(formatHoursMinutes(35)).toBe("35 мин");
    expect(formatHoursMinutes(60)).toBe("1 ч");
    expect(formatHoursMinutes(90)).toBe("1 ч 30 мин");
  });

  it("доля бюджета может быть больше 100%", () => {
    const share = budgetShare(120, 100);
    expect(share.percent).toBe(120);
    expect(share.share).toBe(1.2);
    expect(share.overrun).toBe(true);
  });

  it("при нулевом плане выполнение — «Нет плана»", () => {
    const result = completionInRange(
      calendarDate("2027-03-01"),
      calendarDate("2027-03-31"),
      [],
      [],
    );
    expect(result.status).toBe("no_plan");
    if (result.status === "no_plan") {
      expect(result.label).toBe(NO_PLAN_LABEL);
      expect(result.label).toBe("Нет плана");
    }
  });

  it("выполнение считает плановые минуты выполненных задач периода", () => {
    const days = [planDay(DAY_10, "2027-03-10"), planDay(DAY_11, "2027-03-11")];
    const tasks = [
      task({
        id: "done",
        planDayId: DAY_10,
        status: "done",
        estimateMinutes: 90,
      }),
      task({
        id: "open",
        planDayId: DAY_11,
        status: "in_progress",
        estimateMinutes: 30,
      }),
    ];
    const result = completionInRange(
      calendarDate("2027-03-10"),
      calendarDate("2027-03-11"),
      tasks,
      days,
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.completedMinutes).toBe(90);
      expect(result.plannedMinutes).toBe(120);
      expect(result.ratio).toBe(0.75);
    }
  });

  it("две проверки одного навыка в один день: побеждает более позднее создание", () => {
    const skill: Pick<Skill, "id" | "startScore"> = {
      id: SKILL_ID,
      startScore: 3,
    };
    const morning: Assessment = {
      id: "assessment-morning",
      assessedOn: calendarDate("2027-03-10"),
      kind: "question",
      cadence: "adhoc",
      prompt: "утро",
      outcome: "",
      evidence: "",
      taskId: null,
      createdAt: new Date("2027-03-10T08:00:00.000Z"),
    };
    const evening: Assessment = {
      id: "assessment-evening",
      assessedOn: calendarDate("2027-03-10"),
      kind: "experiment",
      cadence: "adhoc",
      prompt: "вечер",
      outcome: "",
      evidence: "",
      taskId: null,
      createdAt: new Date("2027-03-10T18:00:00.000Z"),
    };
    const results: AssessmentResult[] = [
      {
        id: "result-morning",
        assessmentId: morning.id,
        skillId: SKILL_ID,
        score: 4,
      },
      {
        id: "result-evening",
        assessmentId: evening.id,
        skillId: SKILL_ID,
        score: 6,
      },
    ];

    expect(currentSkillScore(skill, [morning, evening], results)).toBe(6);
    expect(currentSkillScore(skill, [evening, morning], results)).toBe(6);
    expect(currentSkillScore(skill, [], [])).toBe(3);
  });
});
