import type { PlanId, SkillId } from "./ids";
import type { SkillScore } from "./grade";

export type Skill = {
  id: SkillId;
  planId: PlanId;
  name: string;
  startScore: SkillScore;
  targetScore: SkillScore;
  budgetMinutes: number;
};

/** Навыки и предварительные старт/цель из core.md. */
export const DEFAULT_SKILLS = [
  { name: "Очереди и EDA", startScore: 2, targetScore: 5, budgetMinutes: 34 * 60 },
  { name: "System Design", startScore: 3, targetScore: 5, budgetMinutes: 25 * 60 },
  { name: "PostgreSQL", startScore: 3, targetScore: 5, budgetMinutes: 25 * 60 },
  {
    name: "Распределённые системы",
    startScore: 2,
    targetScore: 4,
    budgetMinutes: 25 * 60,
  },
  { name: "Инфраструктура", startScore: 3, targetScore: 5, budgetMinutes: 25 * 60 },
  { name: "Observability", startScore: 3, targetScore: 5, budgetMinutes: 17 * 60 },
  {
    name: "Производительность",
    startScore: 1,
    targetScore: 4,
    budgetMinutes: 9 * 60,
  },
  { name: "Документация", startScore: 3, targetScore: 5, budgetMinutes: 9 * 60 },
] as const satisfies ReadonlyArray<{
  name: string;
  startScore: SkillScore;
  targetScore: SkillScore;
  budgetMinutes: number;
}>;

export function compareSkillsByDefaultOrder(
  left: Pick<Skill, "name">,
  right: Pick<Skill, "name">,
): number {
  const order = new Map<string, number>(
    DEFAULT_SKILLS.map((skill, index) => [skill.name, index]),
  );
  const leftOrder = order.get(left.name);
  const rightOrder = order.get(right.name);
  if (leftOrder !== undefined && rightOrder !== undefined) {
    return leftOrder - rightOrder;
  }
  if (leftOrder !== undefined) {
    return -1;
  }
  if (rightOrder !== undefined) {
    return 1;
  }
  return left.name.localeCompare(right.name, "ru");
}
