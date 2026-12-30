import { compareCalendarDates } from "./calendar-date";
import type { SkillScore } from "./grade";
import type { AssessmentId, SkillId } from "./ids";
import type { Assessment, AssessmentResult } from "./assessment";
import type { Skill } from "./skill";

export type SkillScoreSkill = Pick<Skill, "id" | "startScore">;
export type SkillScoreAssessment = Pick<Assessment, "id" | "assessedOn" | "createdAt">;
export type SkillScoreResult = Pick<AssessmentResult, "assessmentId" | "skillId" | "score">;

function isLaterAssessment(
  candidate: SkillScoreAssessment,
  current: SkillScoreAssessment,
): boolean {
  const byDate = compareCalendarDates(candidate.assessedOn, current.assessedOn);
  if (byDate !== 0) {
    return byDate > 0;
  }
  return candidate.createdAt.getTime() > current.createdAt.getTime();
}

/**
 * Текущий балл: последняя проверка навыка по дате, при равенстве — по createdAt.
 * Если проверок нет — стартовый балл.
 */
export function currentSkillScore(
  skill: SkillScoreSkill,
  assessments: readonly SkillScoreAssessment[],
  results: readonly SkillScoreResult[],
): SkillScore {
  const assessmentsById = new Map<AssessmentId, SkillScoreAssessment>();
  for (const assessment of assessments) {
    assessmentsById.set(assessment.id, assessment);
  }

  let latest: { assessment: SkillScoreAssessment; score: SkillScore } | null = null;
  for (const result of results) {
    if (result.skillId !== skill.id) {
      continue;
    }
    const assessment = assessmentsById.get(result.assessmentId);
    if (assessment === undefined) {
      continue;
    }
    if (latest === null || isLaterAssessment(assessment, latest.assessment)) {
      latest = { assessment, score: result.score };
    }
  }

  return latest === null ? skill.startScore : latest.score;
}

export function currentSkillScoreFor(
  skillId: SkillId,
  startScore: SkillScore,
  assessments: readonly SkillScoreAssessment[],
  results: readonly SkillScoreResult[],
): SkillScore {
  return currentSkillScore({ id: skillId, startScore }, assessments, results);
}
