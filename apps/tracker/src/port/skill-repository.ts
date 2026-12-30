import type { PlanId, SkillId } from "../domain/ids";
import type { SkillScore } from "../domain/grade";
import type { Skill } from "../domain/skill";

export type CreateSkillInput = {
  planId: PlanId;
  name: string;
  startScore: SkillScore;
  targetScore: SkillScore;
  budgetMinutes: number;
};

export type UpdateSkillInput = {
  name?: string;
  startScore?: SkillScore;
  targetScore?: SkillScore;
  budgetMinutes?: number;
};

export interface SkillRepository {
  create(input: CreateSkillInput): Promise<Skill>;
  findById(id: SkillId): Promise<Skill | null>;
  listByPlan(planId: PlanId): Promise<Skill[]>;
  update(id: SkillId, input: UpdateSkillInput): Promise<Skill>;
}
