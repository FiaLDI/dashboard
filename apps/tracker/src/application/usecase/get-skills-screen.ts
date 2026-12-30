import { formatHoursMinutes } from "../../domain/minutes";
import { SKILL_SCORE_LABELS } from "../../domain/grade";
import { compareSkillsByDefaultOrder } from "../../domain/skill";
import { currentSkillScore } from "../../domain/skill-score";
import { formatPeriodLabel, SKILL_COLORS, SKILL_ICONS } from "./load-board";
import { DEFAULT_PLAN } from "../../domain/plan";
import { findPlan } from "./screen-read";
import type { SkillCard, SkillsScreen } from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

export async function getSkillsScreen(
  ports: TrackerPorts,
  requestedSkillId?: string,
): Promise<SkillsScreen> {
  const stored = await findPlan(ports);
  if (!stored) {
    return {
      status: "empty",
      title: "Компетенции",
      subtitle: formatPeriodLabel(DEFAULT_PLAN.startsOn, DEFAULT_PLAN.endsOn),
      emptySkills: "Компетенции ещё не заданы",
      emptyHistory: "История проверок пуста",
      emptyTasks: "Связанных задач пока нет",
      selectedSkillId: null,
      skills: [],
    };
  }
  const plan = stored;
  const [skills, assessments, results, tasks, days, extraLinks] = await Promise.all([
    ports.skills.listByPlan(plan.id),
    ports.assessments.list(),
    ports.assessments.listAllResults(),
    ports.tasks.listSummaries(),
    ports.planDays.listByPlan(plan.id),
    ports.tasks.listExtraSkillIds(),
  ]);
  const extraByTask = new Map<string, string[]>();
  for (const link of extraLinks) {
    const current = extraByTask.get(link.taskId) ?? [];
    current.push(link.skillId);
    extraByTask.set(link.taskId, current);
  }
  const ordered = [...skills].sort(compareSkillsByDefaultOrder);
  const dayById = new Map(days.map((day) => [day.id, day.date]));
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const assessmentById = new Map(assessments.map((item) => [item.id, item]));

  const cards: SkillCard[] = ordered.map((skill, index) => {
    const history = results
      .filter((result) => result.skillId === skill.id)
      .map((result) => {
        const assessment = assessmentById.get(result.assessmentId);
        if (!assessment) {
          return null;
        }
        const task = assessment.taskId ? taskById.get(assessment.taskId) : undefined;
        return {
          assessmentId: assessment.id,
          assessedOn: assessment.assessedOn,
          prompt: assessment.prompt,
          outcome: assessment.outcome,
          evidence: assessment.evidence,
          score: result.score,
          scoreLabel: SKILL_SCORE_LABELS[result.score],
          taskKey: task?.key ?? null,
          createdAt: assessment.createdAt,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((left, right) => {
        if (left.assessedOn !== right.assessedOn) {
          return left.assessedOn < right.assessedOn ? 1 : -1;
        }
        return right.createdAt.getTime() - left.createdAt.getTime();
      })
      .map((item) => ({
        assessmentId: item.assessmentId,
        assessedOn: item.assessedOn,
        prompt: item.prompt,
        outcome: item.outcome,
        evidence: item.evidence,
        score: item.score,
        scoreLabel: item.scoreLabel,
        taskKey: item.taskKey,
      }));

    const related = tasks
      .filter(
        (task) =>
          task.primarySkillId === skill.id ||
          (extraByTask.get(task.id) ?? []).includes(skill.id),
      )
      .flatMap((task) => {
        const plannedOn = dayById.get(task.planDayId);
        if (!plannedOn) {
          return [];
        }
        return [
          {
            id: task.id,
            key: task.key,
            title: task.title,
            plannedOn,
            result: task.result,
          },
        ];
      });

    const currentScore = currentSkillScore(skill, assessments, results);
    return {
      id: skill.id,
      name: skill.name,
      startScore: skill.startScore,
      startLabel: SKILL_SCORE_LABELS[skill.startScore],
      currentScore,
      currentLabel: SKILL_SCORE_LABELS[currentScore],
      targetScore: skill.targetScore,
      targetLabel: SKILL_SCORE_LABELS[skill.targetScore],
      budgetLabel: formatHoursMinutes(skill.budgetMinutes),
      color: SKILL_COLORS[index] ?? "#087968",
      icon: SKILL_ICONS[index] ?? "skills",
      history,
      tasks: related,
    };
  });

  const selected =
    cards.find((skill) => skill.id === requestedSkillId)?.id ?? cards[0]?.id ?? null;

  return {
    status: cards.length === 0 ? "empty" : "ready",
    title: "Компетенции",
    subtitle: formatPeriodLabel(plan.startsOn, plan.endsOn),
    emptySkills: "Компетенции ещё не заданы",
    emptyHistory: "История проверок пуста",
    emptyTasks: "Связанных задач пока нет",
    selectedSkillId: selected,
    skills: cards,
  };
}
