export const GRADES = [
  "junior",
  "junior_plus",
  "middle_minus",
  "middle",
  "middle_plus",
  "senior",
  "staff",
] as const;

export type Grade = (typeof GRADES)[number];

export const GRADE_LABELS: Record<Grade, string> = {
  junior: "Junior",
  junior_plus: "Junior+",
  middle_minus: "Middle−",
  middle: "Middle",
  middle_plus: "Middle+",
  senior: "Senior",
  staff: "Staff",
};

export const SKILL_SCORE_MIN = 1;
export const SKILL_SCORE_MAX = 7;

export type SkillScore = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function isSkillScore(value: number): value is SkillScore {
  return Number.isInteger(value) && value >= SKILL_SCORE_MIN && value <= SKILL_SCORE_MAX;
}

export function isGrade(value: string): value is Grade {
  return (GRADES as readonly string[]).includes(value);
}

export const SKILL_SCORE_LABELS: Record<SkillScore, string> = {
  1: GRADE_LABELS.junior,
  2: GRADE_LABELS.junior_plus,
  3: GRADE_LABELS.middle_minus,
  4: GRADE_LABELS.middle,
  5: GRADE_LABELS.middle_plus,
  6: GRADE_LABELS.senior,
  7: GRADE_LABELS.staff,
};

export function skillScoreFromGrade(grade: Grade): SkillScore {
  const index = GRADES.indexOf(grade);
  return (index + 1) as SkillScore;
}

export function gradeFromSkillScore(score: SkillScore): Grade {
  const grade = GRADES[score - 1];
  if (grade === undefined) {
    throw new Error(`Балл навыка вне шкалы 1–7: ${score}`);
  }
  return grade;
}
