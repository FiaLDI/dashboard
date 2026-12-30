import { budgetShare } from "../../domain/budget";
import type { CalendarDate } from "../../domain/calendar-date";
import { completionInRange, NO_PLAN_LABEL } from "../../domain/completion";
import { formatHoursMinutes, sumMinutes } from "../../domain/minutes";
import {
  factMinutesInRange,
  plannedMinutesInRange,
} from "../../domain/plan-fact";
import {
  monthEnd,
  monthStart,
  monthsInRange,
  weeksInRange,
} from "../../domain/period";
import { compareSkillsByDefaultOrder } from "../../domain/skill";
import type { Skill } from "../../domain/skill";
import type { TaskSummary } from "../../port/task-repository";
import type { Worklog } from "../../domain/worklog";
import type { PlanDay } from "../../domain/plan-day";
import { DEFAULT_PLAN } from "../../domain/plan";
import { findPlan } from "./screen-read";
import { formatPeriodLabel, formatWeekTitle, MONTH_LABELS } from "./load-board";
import type {
  AnalyticsBudgetSlice,
  AnalyticsDirectionRow,
  AnalyticsMonthRow,
  AnalyticsScreen,
  AnalyticsWeekRow,
} from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

function percentLabel(percent: number): string {
  if (!Number.isFinite(percent)) {
    return "∞";
  }
  return `${Math.round(percent)}%`;
}

function barPercent(percent: number): number {
  if (!Number.isFinite(percent)) {
    return 100;
  }
  return Math.min(100, Math.max(0, percent));
}

function clipRange(
  from: CalendarDate,
  to: CalendarDate,
  startsOn: CalendarDate,
  endsOn: CalendarDate,
): { from: CalendarDate; to: CalendarDate } {
  return {
    from: from < startsOn ? startsOn : from,
    to: to > endsOn ? endsOn : to,
  };
}

function budgetSlice(
  factMinutes: number,
  planMinutes: number,
  budgetMinutes: number,
): AnalyticsBudgetSlice {
  const share = budgetShare(factMinutes, budgetMinutes);
  return {
    factMinutes,
    factLabel: formatHoursMinutes(factMinutes),
    planMinutes,
    planLabel: formatHoursMinutes(planMinutes),
    budgetMinutes,
    budgetLabel: formatHoursMinutes(budgetMinutes),
    percent: share.percent,
    percentLabel: percentLabel(share.percent),
    barPercent: barPercent(share.percent),
    overrun: share.overrun,
  };
}

function directionRow(
  skill: Skill,
  from: CalendarDate,
  to: CalendarDate,
  tasks: readonly TaskSummary[],
  days: readonly PlanDay[],
  worklogs: readonly Worklog[],
): AnalyticsDirectionRow {
  const factMinutes = factMinutesInRange(from, to, worklogs, tasks, skill.id);
  const planMinutes = plannedMinutesInRange(from, to, tasks, days, skill.id);
  return {
    skillId: skill.id,
    name: skill.name,
    ...budgetSlice(factMinutes, planMinutes, skill.budgetMinutes),
  };
}

export async function getAnalyticsScreen(
  ports: TrackerPorts,
): Promise<AnalyticsScreen> {
  const stored = await findPlan(ports);
  if (!stored) {
    return {
      status: "empty",
      title: "Аналитика",
      subtitle: formatPeriodLabel(DEFAULT_PLAN.startsOn, DEFAULT_PLAN.endsOn),
      emptyDirections: "Нет данных по направлениям",
      emptyMonths: "Нет данных по месяцам",
      emptyWeeks: "Нет данных по неделям",
      emptyCompletion: NO_PLAN_LABEL,
      periodStartsOn: DEFAULT_PLAN.startsOn,
      periodEndsOn: DEFAULT_PLAN.endsOn,
      totalFactMinutes: 0,
      totalFactLabel: formatHoursMinutes(0),
      totalPlanMinutes: 0,
      totalPlanLabel: formatHoursMinutes(0),
      totalBudgetMinutes: DEFAULT_PLAN.totalBudgetMinutes,
      totalBudgetLabel: formatHoursMinutes(DEFAULT_PLAN.totalBudgetMinutes),
      budgetPercent: 0,
      budgetPercentLabel: percentLabel(0),
      budgetBarPercent: 0,
      budgetOverrun: false,
      months: [],
      weeks: [],
      directions: [],
      completionStatus: "no_plan",
      completionLabel: NO_PLAN_LABEL,
      completionPercent: null,
      completedMinutes: 0,
      plannedMinutes: 0,
      completedMinutesLabel: formatHoursMinutes(0),
      plannedMinutesLabel: formatHoursMinutes(0),
      doneTaskCount: 0,
      taskCount: 0,
    };
  }
  const plan = stored;
  const [monthBudgets, skills, worklogs, tasks, days] = await Promise.all([
    ports.plans.listMonthBudgets(plan.id),
    ports.skills.listByPlan(plan.id),
    ports.worklogs.list(),
    ports.tasks.listSummaries(),
    ports.planDays.listByPlan(plan.id),
  ]);

  const budgetByMonth = new Map(
    monthBudgets.map((item) => [`${item.year}-${item.month}`, item]),
  );

  const months: AnalyticsMonthRow[] = monthsInRange(
    plan.startsOn,
    plan.endsOn,
  ).map(({ year, month }) => {
    const stored = budgetByMonth.get(`${year}-${month}`);
    const range = clipRange(
      monthStart(year, month),
      monthEnd(year, month),
      plan.startsOn,
      plan.endsOn,
    );
    const factMinutes = factMinutesInRange(range.from, range.to, worklogs);
    const planMinutes = plannedMinutesInRange(
      range.from,
      range.to,
      tasks,
      days,
    );
    return {
      year,
      month,
      label: `${MONTH_LABELS[month - 1] ?? ""} ${year}`,
      calendarDate: range.from,
      ...budgetSlice(factMinutes, planMinutes, stored?.budgetMinutes ?? 0),
    };
  });

  const weeks: AnalyticsWeekRow[] = weeksInRange(plan.startsOn, plan.endsOn).map(
    (week) => {
      const range = clipRange(
        week.start,
        week.end,
        plan.startsOn,
        plan.endsOn,
      );
      const planMinutes = plannedMinutesInRange(
        range.from,
        range.to,
        tasks,
        days,
      );
      const factMinutes = factMinutesInRange(range.from, range.to, worklogs);
      return {
        start: week.start,
        end: week.end,
        label: formatWeekTitle(range.from, range.to),
        planMinutes,
        planLabel: formatHoursMinutes(planMinutes),
        factMinutes,
        factLabel: formatHoursMinutes(factMinutes),
      };
    },
  );

  const orderedSkills = [...skills].sort(compareSkillsByDefaultOrder);
  const directions: AnalyticsDirectionRow[] = orderedSkills.map((skill) =>
    directionRow(skill, plan.startsOn, plan.endsOn, tasks, days, worklogs),
  );

  const assignedFact = sumMinutes(directions.map((row) => row.factMinutes));
  const assignedPlan = sumMinutes(directions.map((row) => row.planMinutes));
  const unassignedFact =
    factMinutesInRange(plan.startsOn, plan.endsOn, worklogs) - assignedFact;
  const unassignedPlan =
    plannedMinutesInRange(plan.startsOn, plan.endsOn, tasks, days) -
    assignedPlan;
  if (unassignedFact > 0 || unassignedPlan > 0) {
    directions.push({
      skillId: null,
      name: "Без направления",
      ...budgetSlice(unassignedFact, unassignedPlan, 0),
    });
  }

  const totalFactMinutes = factMinutesInRange(
    plan.startsOn,
    plan.endsOn,
    worklogs,
  );
  const totalPlanMinutes = plannedMinutesInRange(
    plan.startsOn,
    plan.endsOn,
    tasks,
    days,
  );
  const totalShare = budgetShare(totalFactMinutes, plan.totalBudgetMinutes);
  const completion = completionInRange(
    plan.startsOn,
    plan.endsOn,
    tasks,
    days,
  );

  const dates = new Map(days.map((day) => [day.id, day.date]));
  const periodTasks = tasks.filter((task) => {
    const plannedOn = dates.get(task.planDayId);
    return (
      plannedOn !== undefined &&
      plannedOn >= plan.startsOn &&
      plannedOn <= plan.endsOn
    );
  });

  return {
    status: "ready",
    title: "Аналитика",
    subtitle: formatPeriodLabel(plan.startsOn, plan.endsOn),
    emptyDirections: "Нет данных по направлениям",
    emptyMonths: "Нет данных по месяцам",
    emptyWeeks: "Нет данных по неделям",
    emptyCompletion: NO_PLAN_LABEL,
    periodStartsOn: plan.startsOn,
    periodEndsOn: plan.endsOn,
    totalFactMinutes,
    totalFactLabel: formatHoursMinutes(totalFactMinutes),
    totalPlanMinutes,
    totalPlanLabel: formatHoursMinutes(totalPlanMinutes),
    totalBudgetMinutes: plan.totalBudgetMinutes,
    totalBudgetLabel: formatHoursMinutes(plan.totalBudgetMinutes),
    budgetPercent: totalShare.percent,
    budgetPercentLabel: percentLabel(totalShare.percent),
    budgetBarPercent: barPercent(totalShare.percent),
    budgetOverrun: totalShare.overrun,
    months,
    weeks,
    directions,
    completionStatus: completion.status,
    completionLabel:
      completion.status === "no_plan"
        ? completion.label
        : percentLabel(completion.percent),
    completionPercent:
      completion.status === "ok" ? completion.percent : null,
    completedMinutes: completion.completedMinutes,
    plannedMinutes: completion.plannedMinutes,
    completedMinutesLabel: formatHoursMinutes(completion.completedMinutes),
    plannedMinutesLabel: formatHoursMinutes(completion.plannedMinutes),
    doneTaskCount: periodTasks.filter((task) => task.status === "done").length,
    taskCount: periodTasks.length,
  };
}
