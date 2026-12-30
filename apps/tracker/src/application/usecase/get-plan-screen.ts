import { budgetShare } from "../../domain/budget";
import { GRADE_LABELS } from "../../domain/grade";
import { formatHoursMinutes, sumMinutes } from "../../domain/minutes";
import { factMinutesInRange } from "../../domain/plan-fact";
import {
  monthEnd,
  monthStart,
  monthsInRange,
} from "../../domain/period";
import { compareSkillsByDefaultOrder } from "../../domain/skill";
import { formatPeriodLabel, MONTH_LABELS } from "./load-board";
import { DEFAULT_PLAN } from "../../domain/plan";
import { findPlan } from "./screen-read";
import type { PlanScreen } from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

function hoursParts(totalMinutes: number): { hours: number; minutes: number } {
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

function percentOf(factMinutes: number, budgetMinutes: number): number {
  const share = budgetShare(factMinutes, budgetMinutes);
  if (!Number.isFinite(share.percent)) {
    return 100;
  }
  return Math.min(100, share.percent);
}

export async function getPlanScreen(ports: TrackerPorts): Promise<PlanScreen> {
  const stored = await findPlan(ports);
  if (!stored) {
    return {
      status: "empty",
      title: "План развития",
      subtitle: formatPeriodLabel(DEFAULT_PLAN.startsOn, DEFAULT_PLAN.endsOn),
      empty: "Месяцы плана появятся после создания плана",
      startGrade: DEFAULT_PLAN.startGrade,
      targetGrade: DEFAULT_PLAN.targetGrade,
      startGradeLabel: GRADE_LABELS[DEFAULT_PLAN.startGrade],
      targetGradeLabel: GRADE_LABELS[DEFAULT_PLAN.targetGrade],
      totalBudgetMinutes: DEFAULT_PLAN.totalBudgetMinutes,
      totalBudgetLabel: formatHoursMinutes(DEFAULT_PLAN.totalBudgetMinutes),
      monthBudgetSumLabel: formatHoursMinutes(0),
      skillBudgetSumLabel: formatHoursMinutes(0),
      months: [],
      skills: [],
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
  const dayById = new Map(days.map((day) => [day.id, day.date]));

  const budgetByMonth = new Map(
    monthBudgets.map((item) => [`${item.year}-${item.month}`, item]),
  );
  const months = monthsInRange(plan.startsOn, plan.endsOn).map(({ year, month }) => {
    const stored = budgetByMonth.get(`${year}-${month}`);
    const budgetMinutes = stored?.budgetMinutes ?? 0;
    const from = monthStart(year, month);
    const to = monthEnd(year, month);
    const rangeFrom = from < plan.startsOn ? plan.startsOn : from;
    const rangeTo = to > plan.endsOn ? plan.endsOn : to;
    const factMinutes = factMinutesInRange(rangeFrom, rangeTo, worklogs);
    const taskCount = tasks.filter((task) => {
      const plannedOn = dayById.get(task.planDayId);
      return (
        plannedOn !== undefined &&
        plannedOn >= rangeFrom &&
        plannedOn <= rangeTo
      );
    }).length;
    const share = budgetShare(factMinutes, budgetMinutes);
    const parts = hoursParts(budgetMinutes);
    return {
      year,
      month,
      label: `${MONTH_LABELS[month - 1] ?? ""} ${year}`,
      topic: stored?.topic ?? "",
      budgetMinutes,
      budgetHours: parts.hours,
      budgetRestMinutes: parts.minutes,
      budgetLabel: formatHoursMinutes(budgetMinutes),
      factMinutes,
      factLabel: formatHoursMinutes(factMinutes),
      taskCount,
      percent: percentOf(factMinutes, budgetMinutes),
      overrun: share.overrun,
      calendarDate: rangeFrom,
    };
  });

  const orderedSkills = [...skills].sort(compareSkillsByDefaultOrder);
  const skillCards = orderedSkills.map((skill) => {
    const parts = hoursParts(skill.budgetMinutes);
    return {
      id: skill.id,
      name: skill.name,
      budgetMinutes: skill.budgetMinutes,
      budgetHours: parts.hours,
      budgetRestMinutes: parts.minutes,
      budgetLabel: formatHoursMinutes(skill.budgetMinutes),
    };
  });

  return {
    status: "ready",
    title: "План развития",
    subtitle: formatPeriodLabel(plan.startsOn, plan.endsOn),
    empty: "Месяцы плана появятся после создания плана",
    startGrade: plan.startGrade,
    targetGrade: plan.targetGrade,
    startGradeLabel: GRADE_LABELS[plan.startGrade],
    targetGradeLabel: GRADE_LABELS[plan.targetGrade],
    totalBudgetMinutes: plan.totalBudgetMinutes,
    totalBudgetLabel: formatHoursMinutes(plan.totalBudgetMinutes),
    monthBudgetSumLabel: formatHoursMinutes(
      sumMinutes(months.map((month) => month.budgetMinutes)),
    ),
    skillBudgetSumLabel: formatHoursMinutes(
      sumMinutes(skillCards.map((skill) => skill.budgetMinutes)),
    ),
    months,
    skills: skillCards,
  };
}
