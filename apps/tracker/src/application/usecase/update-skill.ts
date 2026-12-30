import { NotFoundError, ValidationError } from "../../domain/errors";
import { isSkillScore, type SkillScore } from "../../domain/grade";
import type { Skill } from "../../domain/skill";
import type { TrackerPorts } from "./tracker-ports";

export type UpdateSkillCommand = {
  id: string;
  startScore: number;
  targetScore: number;
};

function readScore(value: number, label: string): SkillScore {
  if (!isSkillScore(value)) {
    throw new ValidationError(`${label} должен быть целым баллом от 1 до 7`);
  }
  return value;
}

/** Старт и цель навыка меняются только вручную. Текущий балл считается по проверкам. */
export async function updateSkill(
  ports: TrackerPorts,
  command: UpdateSkillCommand,
): Promise<Skill> {
  const skill = await ports.skills.findById(command.id);
  if (!skill) {
    throw new NotFoundError("Skill", "Навык не найден");
  }
  return ports.skills.update(skill.id, {
    startScore: readScore(command.startScore, "Стартовый балл"),
    targetScore: readScore(command.targetScore, "Целевой балл"),
  });
}
