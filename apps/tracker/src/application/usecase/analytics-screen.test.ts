import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { budgetShare } from "../../domain/budget";
import { completionInRange, NO_PLAN_LABEL } from "../../domain/completion";
import {
  factMinutesInRange,
  plannedMinutesInRange,
} from "../../domain/plan-fact";
import { monthEnd, monthStart } from "../../domain/period";
import { changeTaskStatus } from "./change-task-status";
import { createTask } from "./create-task";
import { createWorklog } from "./create-worklog";
import { ensurePlanStructure } from "./ensure-plan-structure";
import { getAnalyticsScreen } from "./get-analytics-screen";
import { getOverviewScreen } from "./get-overview";
import { getPlanScreen } from "./get-plan-screen";
import { createMemoryPorts } from "./testing/memory-repos";

const here = dirname(fileURLToPath(import.meta.url));

describe("экран аналитики", () => {
  it("считает агрегаты теми же функциями шага 3, что обзор и план", async () => {
    const ports = createMemoryPorts();
    const plan = await ensurePlanStructure(ports);
    const skill = (await ports.skills.listByPlan(plan.id))[0];
    expect(skill).toBeDefined();
    if (!skill) {
      return;
    }

    const task = await createTask(ports, {
      title: "DEV-001 проверка аналитики",
      plannedOn: "2027-01-01",
      estimateMinutes: 45,
      primarySkillId: skill.id,
    });
    await createWorklog(ports, {
      taskId: task.id,
      workedOn: "2027-01-02",
      hours: 0,
      minutes: 20,
    });
    await changeTaskStatus(ports, task.id, "done");

    const analytics = await getAnalyticsScreen(ports);
    const overview = await getOverviewScreen(ports, "2027-01-01");
    const planScreen = await getPlanScreen(ports);
    const worklogs = await ports.worklogs.list();
    const tasks = await ports.tasks.list();
    const days = await ports.planDays.listByPlan(plan.id);

    const january = analytics.months.find((month) => month.month === 1);
    const planJanuary = planScreen.months.find((month) => month.month === 1);
    expect(january).toBeDefined();
    expect(planJanuary).toBeDefined();

    const januaryFact = factMinutesInRange(
      monthStart(2027, 1),
      monthEnd(2027, 1),
      worklogs,
    );
    const periodFact = factMinutesInRange(plan.startsOn, plan.endsOn, worklogs);
    const periodPlan = plannedMinutesInRange(
      plan.startsOn,
      plan.endsOn,
      tasks,
      days,
    );
    const completion = completionInRange(
      plan.startsOn,
      plan.endsOn,
      tasks,
      days,
    );
    const totalShare = budgetShare(periodFact, plan.totalBudgetMinutes);

    expect(january?.factMinutes).toBe(januaryFact);
    expect(january?.factMinutes).toBe(planJanuary?.factMinutes);
    expect(january?.factLabel).toBe(planJanuary?.factLabel);
    expect(january?.budgetMinutes).toBe(planJanuary?.budgetMinutes);
    expect(analytics.totalFactMinutes).toBe(periodFact);
    expect(analytics.totalFactLabel).toBe(overview.budgetSpentLabel);
    expect(analytics.totalBudgetLabel).toBe(overview.budgetTotalLabel);
    expect(analytics.budgetPercent).toBe(totalShare.percent);
    expect(analytics.totalPlanMinutes).toBe(periodPlan);
    expect(completion.status).toBe("ok");
    if (completion.status === "ok") {
      expect(analytics.completionPercent).toBe(completion.percent);
      expect(analytics.completedMinutes).toBe(completion.completedMinutes);
      expect(analytics.plannedMinutes).toBe(completion.plannedMinutes);
    }

    const firstWeek = analytics.weeks[0];
    expect(firstWeek?.planMinutes).toBe(45);
    expect(firstWeek?.factMinutes).toBe(20);
    expect(overview.weekPlanLabel).toBe(firstWeek?.planLabel);
    expect(overview.weekFactLabel).toBe(firstWeek?.factLabel);

    const direction = analytics.directions.find((row) => row.skillId === skill.id);
    expect(direction?.factMinutes).toBe(
      factMinutesInRange(
        plan.startsOn,
        plan.endsOn,
        worklogs,
        tasks,
        skill.id,
      ),
    );
    expect(direction?.planMinutes).toBe(
      plannedMinutesInRange(
        plan.startsOn,
        plan.endsOn,
        tasks,
        days,
        skill.id,
      ),
    );
  });

  it("показывает перерасход и процент бюджета больше 100", async () => {
    const ports = createMemoryPorts();
    const plan = await ensurePlanStructure(ports);
    const skill = (await ports.skills.listByPlan(plan.id))[0];
    const januaryBudget = (await ports.plans.listMonthBudgets(plan.id)).find(
      (item) => item.month === 1,
    );
    expect(skill).toBeDefined();
    expect(januaryBudget).toBeDefined();
    if (!skill || !januaryBudget) {
      return;
    }

    const task = await createTask(ports, {
      title: "Перерасход января",
      plannedOn: "2027-01-01",
      estimateMinutes: 45,
      primarySkillId: skill.id,
    });
    await createWorklog(ports, {
      taskId: task.id,
      workedOn: "2027-01-02",
      hours: 35,
      minutes: 0,
    });

    const analytics = await getAnalyticsScreen(ports);
    const january = analytics.months.find((month) => month.month === 1);
    const direction = analytics.directions.find((row) => row.skillId === skill.id);
    const januaryShare = budgetShare(35 * 60, januaryBudget.budgetMinutes);
    const skillShare = budgetShare(35 * 60, skill.budgetMinutes);

    expect(januaryShare.percent).toBeGreaterThan(100);
    expect(january?.overrun).toBe(true);
    expect(january?.percent).toBe(januaryShare.percent);
    expect(january?.percentLabel).toBe(`${Math.round(januaryShare.percent)}%`);
    expect(skillShare.percent).toBeGreaterThan(100);
    expect(direction?.overrun).toBe(true);
    expect(direction?.percent).toBe(skillShare.percent);
    expect(direction?.percentLabel).toBe(`${Math.round(skillShare.percent)}%`);
  });

  it("пустой период без плана показывает «Нет плана»", async () => {
    const ports = createMemoryPorts();
    await ensurePlanStructure(ports);

    const analytics = await getAnalyticsScreen(ports);
    const plan = await ports.plans.findFirst();
    const tasks = await ports.tasks.list();
    const days = plan ? await ports.planDays.listByPlan(plan.id) : [];
    const completion = completionInRange(
      analytics.periodStartsOn,
      analytics.periodEndsOn,
      tasks,
      days,
    );

    expect(tasks).toHaveLength(0);
    expect(completion.status).toBe("no_plan");
    expect(analytics.completionStatus).toBe("no_plan");
    expect(analytics.completionLabel).toBe(NO_PLAN_LABEL);
    expect(analytics.completionLabel).toBe("Нет плана");
    expect(analytics.months.every((month) => month.factMinutes === 0)).toBe(
      true,
    );
  });

  it("use case аналитики вызывает функции шага 3", () => {
    const source = readFileSync(join(here, "get-analytics-screen.ts"), "utf8");
    expect(source).toMatch(/from "\.\.\/\.\.\/domain\/budget"/);
    expect(source).toMatch(/budgetShare/);
    expect(source).toMatch(/from "\.\.\/\.\.\/domain\/plan-fact"/);
    expect(source).toMatch(/factMinutesInRange/);
    expect(source).toMatch(/plannedMinutesInRange/);
    expect(source).toMatch(/from "\.\.\/\.\.\/domain\/completion"/);
    expect(source).toMatch(/completionInRange/);
    expect(source).toMatch(/weeksInRange/);
    expect(source).toMatch(/monthsInRange/);
  });
});
