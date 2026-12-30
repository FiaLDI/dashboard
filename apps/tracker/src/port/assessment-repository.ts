import type { CalendarDate } from "../domain/calendar-date";
import type {
  Assessment,
  AssessmentCadence,
  AssessmentKind,
  AssessmentResult,
} from "../domain/assessment";
import type { SkillScore } from "../domain/grade";
import type { AssessmentId, SkillId, TaskId } from "../domain/ids";

export type CreateAssessmentResultInput = {
  skillId: SkillId;
  score: SkillScore;
};

export type CreateAssessmentInput = {
  assessedOn: CalendarDate;
  kind: AssessmentKind;
  cadence?: AssessmentCadence;
  prompt: string;
  outcome?: string;
  evidence?: string;
  taskId?: TaskId | null;
  results: CreateAssessmentResultInput[];
};

export type UpdateAssessmentInput = {
  assessedOn?: CalendarDate;
  kind?: AssessmentKind;
  cadence?: AssessmentCadence;
  prompt?: string;
  outcome?: string;
  evidence?: string;
  taskId?: TaskId | null;
};

export interface AssessmentRepository {
  create(input: CreateAssessmentInput): Promise<{
    assessment: Assessment;
    results: AssessmentResult[];
  }>;
  findById(id: AssessmentId): Promise<Assessment | null>;
  list(): Promise<Assessment[]>;
  listResults(assessmentId: AssessmentId): Promise<AssessmentResult[]>;
  listAllResults(): Promise<AssessmentResult[]>;
  update(id: AssessmentId, input: UpdateAssessmentInput): Promise<Assessment>;
  replaceResults(
    assessmentId: AssessmentId,
    results: CreateAssessmentResultInput[],
  ): Promise<AssessmentResult[]>;
}
