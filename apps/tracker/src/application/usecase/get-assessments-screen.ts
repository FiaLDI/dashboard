import {
  ASSESSMENT_CADENCE_LABELS,
  ASSESSMENT_KIND_LABELS,
} from "../../domain/assessment";
import { SKILL_SCORE_LABELS } from "../../domain/grade";
import { compareSkillsByDefaultOrder } from "../../domain/skill";
import { formatPeriodLabel } from "./load-board";
import { DEFAULT_PLAN } from "../../domain/plan";
import { findPlan } from "./screen-read";
import type { AssessmentHistoryItem, AssessmentsScreen } from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

export async function getAssessmentsScreen(
  ports: TrackerPorts,
): Promise<AssessmentsScreen> {
  const stored = await findPlan(ports);
  if (!stored) {
    return {
      status: "empty",
      title: "Проверки",
      subtitle: formatPeriodLabel(DEFAULT_PLAN.startsOn, DEFAULT_PLAN.endsOn),
      emptyHistory: "История проверок пуста",
      emptyMonthly: "Запланируйте ежемесячную проверку и введите вопрос сами",
      emptyQuarterly: "Запланируйте квартальное интервью и введите тему сами",
      periodStartsOn: DEFAULT_PLAN.startsOn,
      periodEndsOn: DEFAULT_PLAN.endsOn,
      defaultDate: DEFAULT_PLAN.startsOn,
      skills: [],
      tasks: [],
      history: [],
      monthly: [],
      quarterly: [],
    };
  }
  const plan = stored;
  const [skills, assessments, results, tasks] = await Promise.all([
    ports.skills.listByPlan(plan.id),
    ports.assessments.list(),
    ports.assessments.listAllResults(),
    ports.tasks.listSummaries(),
  ]);
  const orderedSkills = [...skills].sort(compareSkillsByDefaultOrder);
  const skillById = new Map(orderedSkills.map((skill) => [skill.id, skill]));
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const resultsByAssessment = new Map<string, typeof results>();
  for (const result of results) {
    const current = resultsByAssessment.get(result.assessmentId) ?? [];
    current.push(result);
    resultsByAssessment.set(result.assessmentId, current);
  }

  const history: AssessmentHistoryItem[] = [...assessments]
    .sort((left, right) => {
      if (left.assessedOn !== right.assessedOn) {
        return left.assessedOn < right.assessedOn ? 1 : -1;
      }
      return right.createdAt.getTime() - left.createdAt.getTime();
    })
    .map((assessment) => {
      const stored = resultsByAssessment.get(assessment.id) ?? [];
      const task = assessment.taskId ? taskById.get(assessment.taskId) : undefined;
      return {
        id: assessment.id,
        assessedOn: assessment.assessedOn,
        kind: assessment.kind,
        kindLabel: ASSESSMENT_KIND_LABELS[assessment.kind],
        cadence: assessment.cadence,
        cadenceLabel: ASSESSMENT_CADENCE_LABELS[assessment.cadence],
        prompt: assessment.prompt,
        outcome: assessment.outcome,
        evidence: assessment.evidence,
        recorded: stored.length > 0,
        taskId: assessment.taskId,
        taskKey: task?.key ?? null,
        results: stored.map((result) => ({
          skillId: result.skillId,
          skillName: skillById.get(result.skillId)?.name ?? "Навык",
          score: result.score,
          scoreLabel: SKILL_SCORE_LABELS[result.score],
        })),
      };
    });

  return {
    status: history.length === 0 ? "empty" : "ready",
    title: "Проверки",
    subtitle: formatPeriodLabel(plan.startsOn, plan.endsOn),
    emptyHistory: "История проверок пуста",
    emptyMonthly: "Запланируйте ежемесячную проверку и введите вопрос сами",
    emptyQuarterly: "Запланируйте квартальное интервью и введите тему сами",
    periodStartsOn: plan.startsOn,
    periodEndsOn: plan.endsOn,
    defaultDate: plan.startsOn,
    skills: orderedSkills.map((skill) => ({ id: skill.id, name: skill.name })),
    tasks: tasks.map((task) => ({
      id: task.id,
      key: task.key,
      title: task.title,
    })),
    history,
    monthly: history.filter((item) => item.cadence === "monthly"),
    quarterly: history.filter((item) => item.cadence === "quarterly"),
  };
}
