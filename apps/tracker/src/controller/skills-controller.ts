import { getSkillsScreen } from "../application/usecase/get-skills-screen";
import { trackerPorts } from "../composition/tracker";
import { runController } from "./result";

export function loadSkills(skillId?: string) {
  return runController(
    () => getSkillsScreen(trackerPorts(), skillId),
    "Не удалось загрузить компетенции",
  );
}
