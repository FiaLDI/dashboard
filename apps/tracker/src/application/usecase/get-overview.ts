import type { Clock } from "../../port/clock";
import { loadBoard } from "./load-board";
import type { OverviewScreen } from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

function percentLabel(percent: number): string {
  if (!Number.isFinite(percent)) {
    return "∞";
  }
  return `${Math.round(percent)}%`;
}

export async function getOverviewScreen(
  ports: TrackerPorts,
  requestedDate?: string,
  clock?: Clock,
): Promise<OverviewScreen> {
  const board = await loadBoard(ports, requestedDate, clock, "overview");
  const hasContent =
    board.taskCount > 0 ||
    board.skills.length > 0 ||
    board.nearestAssessment !== null ||
    board.budget.spentMinutes > 0;

  return {
    status: hasContent ? "ready" : "empty",
    title: "Мой прогресс",
    subtitle: board.selectedDateLabel,
    emptyPlan: "План ещё не заполнен",
    emptyWeek: "Нет данных за неделю",
    emptyDay: "Задач нет",
    emptySkills: "Компетенции появятся вместе с планом",
    emptyCheck: "Проверок пока нет",
    selectedDate: board.selectedDate,
    periodStartsOn: board.periodStartsOn,
    periodEndsOn: board.periodEndsOn,
    startGradeLabel: board.startGradeLabel,
    targetGradeLabel: board.targetGradeLabel,
    periodLabel: board.periodLabel,
    budgetPercent: Number.isFinite(board.budget.percent)
      ? Math.min(100, board.budget.percent)
      : 100,
    budgetPercentLabel: percentLabel(board.budget.percent),
    budgetSpentLabel: board.budgetSpentLabel,
    budgetTotalLabel: board.budgetTotalLabel,
    budgetOverrun: board.budget.overrun,
    week: board.week,
    weekTitle: board.weekTitle,
    weekPlanLabel: board.weekPlanLabel,
    weekFactLabel: board.weekFactLabel,
    dayTasks: board.dayTasks,
    dayDoneCount: board.dayDoneCount,
    dayTaskCount: board.dayTaskCount,
    skills: board.skills,
    nearestAssessment: board.nearestAssessment,
    listedSkills: board.listedSkills,
  };
}
