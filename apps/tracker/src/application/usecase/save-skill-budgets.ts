import {
  assertBudgetSumMatches,
  budgetMinutesFromHoursAndMinutes,
} from "../../domain/budget";
import { NotFoundError, ValidationError } from "../../domain/errors";
import type { Skill } from "../../domain/skill";
import { ensurePlanStructure } from "./ensure-plan-structure";
import type { TrackerPorts } from "./tracker-ports";

export type SkillBudgetDraft = {
  skillId: string;
  hours: number;
  minutes: number;
};

export async function saveSkillBudgets(
  ports: TrackerPorts,
  drafts: SkillBudgetDraft[],
): Promise<Skill[]> {
  const plan = await ensurePlanStructure(ports);
  const skills = await ports.skills.listByPlan(plan.id);
  if (drafts.length !== skills.length) {
    throw new ValidationError("Нужно указать бюджет каждого навыка");
  }

  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const nextMinutes: number[] = [];
  const updates: Array<{ skill: Skill; budgetMinutes: number }> = [];

  for (const draft of drafts) {
    const skill = byId.get(draft.skillId);
    if (!skill) {
      throw new NotFoundError("Skill", "Навык не найден");
    }
    const budgetMinutes = budgetMinutesFromHoursAndMinutes(
      draft.hours,
      draft.minutes,
    );
    nextMinutes.push(budgetMinutes);
    updates.push({ skill, budgetMinutes });
  }

  if (new Set(drafts.map((draft) => draft.skillId)).size !== drafts.length) {
    throw new ValidationError("Бюджет навыка указан дважды");
  }

  assertBudgetSumMatches(nextMinutes, plan.totalBudgetMinutes, "Бюджеты навыков");

  const saved: Skill[] = [];
  for (const update of updates) {
    saved.push(
      await ports.skills.update(update.skill.id, {
        budgetMinutes: update.budgetMinutes,
      }),
    );
  }
  return saved;
}
