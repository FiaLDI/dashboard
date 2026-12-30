import type { PlanId, SkillId } from "../../domain/ids";
import type {
  CreateSkillInput,
  SkillRepository,
  UpdateSkillInput,
} from "../../port/skill-repository";
import type { TrackerDb } from "../../prisma/db";
import { withMappedDbErrors } from "./errors";
import { mapSkill } from "./mappers";

export class PrismaSkillRepository implements SkillRepository {
  constructor(private readonly db: TrackerDb) {}

  async create(input: CreateSkillInput) {
    return withMappedDbErrors("Skill", async () => {
      const row = await this.db.orm.public.Skill.create({
        planId: input.planId,
        name: input.name,
        startScore: input.startScore,
        targetScore: input.targetScore,
        budgetMinutes: input.budgetMinutes,
      });
      return mapSkill(row);
    });
  }

  async findById(id: SkillId) {
    const row = await this.db.orm.public.Skill.where({ id }).first();
    return row ? mapSkill(row) : null;
  }

  async listByPlan(planId: PlanId) {
    const rows = await this.db.orm.public.Skill.where({ planId })
      .orderBy((skill) => skill.name.asc())
      .all();
    return rows.map(mapSkill);
  }

  async update(id: SkillId, input: UpdateSkillInput) {
    return withMappedDbErrors("Skill", async () => {
      const existing = await this.db.orm.public.Skill.where({ id }).first();
      if (!existing) {
        throw new Error("Навык не найден");
      }
      const updated = await this.db.orm.public.Skill.where({ id }).updateFirst({
        name: input.name ?? existing.name,
        startScore: input.startScore ?? existing.startScore,
        targetScore: input.targetScore ?? existing.targetScore,
        budgetMinutes: input.budgetMinutes ?? existing.budgetMinutes,
      });
      if (!updated) {
        throw new Error("Не удалось обновить навык");
      }
      return mapSkill(updated);
    });
  }
}
