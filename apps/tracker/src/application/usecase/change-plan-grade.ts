import { NotFoundError, ValidationError } from "../../domain/errors";
import { isGrade, type Grade } from "../../domain/grade";
import type { Plan } from "../../domain/plan";
import { ensurePlanStructure } from "./ensure-plan-structure";
import type { TrackerPorts } from "./tracker-ports";

export type ChangePlanGradeCommand = {
  startGrade: string;
  targetGrade: string;
};

function readGrade(value: string, label: string): Grade {
  if (!isGrade(value)) {
    throw new ValidationError(`${label} должен быть значением шкалы грейдов`);
  }
  return value;
}

/** Грейд плана меняется только этой ручной операцией. */
export async function changePlanGrade(
  ports: TrackerPorts,
  command: ChangePlanGradeCommand,
): Promise<Plan> {
  const plan = await ensurePlanStructure(ports);
  const stored = await ports.plans.findById(plan.id);
  if (!stored) {
    throw new NotFoundError("Plan", "План не найден");
  }
  return ports.plans.updateGrades(plan.id, {
    startGrade: readGrade(command.startGrade, "Стартовый грейд"),
    targetGrade: readGrade(command.targetGrade, "Целевой грейд"),
  });
}
