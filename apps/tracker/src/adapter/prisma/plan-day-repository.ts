import type { CalendarDate } from "../../domain/calendar-date";
import type { PlanDayId, PlanId } from "../../domain/ids";
import type { CreatePlanDayInput, PlanDayRepository } from "../../port/plan-day-repository";
import type { TrackerDb } from "../../prisma/db";
import { withMappedDbErrors } from "./errors";
import { mapPlanDay } from "./mappers";

export class PrismaPlanDayRepository implements PlanDayRepository {
  constructor(private readonly db: TrackerDb) {}

  async create(input: CreatePlanDayInput) {
    return withMappedDbErrors("PlanDay", async () => {
      const row = await this.db.orm.public.PlanDay.create({
        planId: input.planId,
        date: input.date,
      });
      return mapPlanDay(row);
    });
  }

  async findById(id: PlanDayId) {
    const row = await this.db.orm.public.PlanDay.where({ id }).first();
    return row ? mapPlanDay(row) : null;
  }

  async findByPlanAndDate(planId: PlanId, date: CalendarDate) {
    const row = await this.db.orm.public.PlanDay.where({ planId, date }).first();
    return row ? mapPlanDay(row) : null;
  }

  async listByPlan(planId: PlanId) {
    const rows = await this.db.orm.public.PlanDay.where({ planId })
      .orderBy((day) => day.date.asc())
      .all();
    return rows.map(mapPlanDay);
  }
}
