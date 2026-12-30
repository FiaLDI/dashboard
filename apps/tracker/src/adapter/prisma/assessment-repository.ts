import type { AssessmentId } from "../../domain/ids";
import type {
  AssessmentRepository,
  CreateAssessmentInput,
  CreateAssessmentResultInput,
  UpdateAssessmentInput,
} from "../../port/assessment-repository";
import type { TrackerDb } from "../../prisma/db";
import { withMappedDbErrors } from "./errors";
import { mapAssessment, mapAssessmentResult } from "./mappers";

export class PrismaAssessmentRepository implements AssessmentRepository {
  constructor(private readonly db: TrackerDb) {}

  async create(input: CreateAssessmentInput) {
    return withMappedDbErrors("Assessment", async () => {
      return this.db.transaction(async (tx) => {
        const assessmentRow = await tx.orm.public.Assessment.create({
          assessedOn: input.assessedOn,
          kind: input.kind,
          cadence: input.cadence ?? "adhoc",
          prompt: input.prompt,
          outcome: input.outcome ?? "",
          evidence: input.evidence ?? "",
          taskId: input.taskId ?? null,
        });
        const results = [];
        for (const result of input.results) {
          const row = await tx.orm.public.AssessmentResult.create({
            assessmentId: assessmentRow.id,
            skillId: result.skillId,
            score: result.score,
          });
          results.push(mapAssessmentResult(row));
        }
        return {
          assessment: mapAssessment(assessmentRow),
          results,
        };
      });
    });
  }

  async findById(id: AssessmentId) {
    const row = await this.db.orm.public.Assessment.where({ id }).first();
    return row ? mapAssessment(row) : null;
  }

  async list() {
    const rows = await this.db.orm.public.Assessment.orderBy((assessment) =>
      assessment.assessedOn.asc(),
    ).all();
    return rows.map(mapAssessment);
  }

  async listResults(assessmentId: AssessmentId) {
    const rows = await this.db.orm.public.AssessmentResult.where({
      assessmentId,
    }).all();
    return rows.map(mapAssessmentResult);
  }

  async listAllResults() {
    const rows = await this.db.orm.public.AssessmentResult.all();
    return rows.map(mapAssessmentResult);
  }

  async update(id: AssessmentId, input: UpdateAssessmentInput) {
    return withMappedDbErrors("Assessment", async () => {
      const existing = await this.db.orm.public.Assessment.where({ id }).first();
      if (!existing) {
        throw new Error("Проверка не найдена");
      }
      const updated = await this.db.orm.public.Assessment.where({ id }).updateFirst({
        assessedOn: input.assessedOn ?? existing.assessedOn,
        kind: input.kind ?? existing.kind,
        cadence: input.cadence ?? existing.cadence,
        prompt: input.prompt ?? existing.prompt,
        outcome: input.outcome ?? existing.outcome,
        evidence: input.evidence ?? existing.evidence,
        taskId: input.taskId === undefined ? existing.taskId : input.taskId,
      });
      if (!updated) {
        throw new Error("Не удалось обновить проверку");
      }
      return mapAssessment(updated);
    });
  }

  async replaceResults(
    assessmentId: AssessmentId,
    results: CreateAssessmentResultInput[],
  ) {
    return withMappedDbErrors("AssessmentResult", async () => {
      return this.db.transaction(async (tx) => {
        const existing = await tx.orm.public.AssessmentResult.where({
          assessmentId,
        }).all();
        for (const row of existing) {
          await tx.orm.public.AssessmentResult.where({ id: row.id }).deleteFirst();
        }
        const stored = [];
        for (const result of results) {
          const row = await tx.orm.public.AssessmentResult.create({
            assessmentId,
            skillId: result.skillId,
            score: result.score,
          });
          stored.push(mapAssessmentResult(row));
        }
        return stored;
      });
    });
  }
}
