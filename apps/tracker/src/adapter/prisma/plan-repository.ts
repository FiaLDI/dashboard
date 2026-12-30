import type {
  PlanRepository,
  CreatePlanInput,
  SaveMonthBudgetInput,
  UpdatePlanGradesInput,
  UpdatePlanPeriodInput,
} from "../../port/plan-repository";
import type { PlanId } from "../../domain/ids";
import type { TrackerDb } from "../../prisma/db";
import { withMappedDbErrors } from "./errors";
import { mapPlan, mapPlanMonthBudget } from "./mappers";

export class PrismaPlanRepository implements PlanRepository {
  constructor(private readonly db: TrackerDb) {}

  async create(input: CreatePlanInput) {
    return withMappedDbErrors("Plan", async () => {
      const row = await this.db.orm.public.Plan.create({
        startsOn: input.startsOn,
        endsOn: input.endsOn,
        timeZone: input.timeZone ?? "Europe/Moscow",
        startGrade: input.startGrade,
        targetGrade: input.targetGrade,
        totalBudgetMinutes: input.totalBudgetMinutes,
      });
      return mapPlan(row);
    });
  }

  async findById(id: PlanId) {
    const row = await this.db.orm.public.Plan.where({ id }).first();
    return row ? mapPlan(row) : null;
  }

  async findFirst() {
    const row = await this.db.orm.public.Plan.orderBy((plan) =>
      plan.createdAt.asc(),
    ).first();
    return row ? mapPlan(row) : null;
  }

  async updateGrades(id: PlanId, input: UpdatePlanGradesInput) {
    return withMappedDbErrors("Plan", async () => {
      const updated = await this.db.orm.public.Plan.where({ id }).updateFirst({
        startGrade: input.startGrade,
        targetGrade: input.targetGrade,
      });
      if (!updated) {
        throw new Error("План не найден");
      }
      return mapPlan(updated);
    });
  }

  async updatePeriod(id: PlanId, input: UpdatePlanPeriodInput) {
    return withMappedDbErrors("Plan", async () => {
      const updated = await this.db.orm.public.Plan.where({ id }).updateFirst({
        endsOn: input.endsOn,
        totalBudgetMinutes: input.totalBudgetMinutes,
      });
      if (!updated) {
        throw new Error("План не найден");
      }
      return mapPlan(updated);
    });
  }

  async saveMonthBudget(input: SaveMonthBudgetInput) {
    return withMappedDbErrors("PlanMonthBudget", async () => {
      const existing = await this.db.orm.public.PlanMonthBudget.where({
        planId: input.planId,
        year: input.year,
        month: input.month,
      }).first();
      if (existing) {
        const updated = await this.db.orm.public.PlanMonthBudget.where({
          id: existing.id,
        }).updateFirst({
          budgetMinutes: input.budgetMinutes,
          topic: input.topic ?? existing.topic,
        });
        if (!updated) {
          throw new Error("Не удалось обновить месячный бюджет");
        }
        return mapPlanMonthBudget(updated);
      }
      const created = await this.db.orm.public.PlanMonthBudget.create({
        planId: input.planId,
        year: input.year,
        month: input.month,
        topic: input.topic ?? "",
        budgetMinutes: input.budgetMinutes,
      });
      return mapPlanMonthBudget(created);
    });
  }

  async listMonthBudgets(planId: PlanId) {
    const rows = await this.db.orm.public.PlanMonthBudget.where({ planId })
      .orderBy((budget) => budget.year.asc())
      .all();
    return rows.map(mapPlanMonthBudget);
  }
}
