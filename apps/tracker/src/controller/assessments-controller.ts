import { getAssessmentsScreen } from "../application/usecase/get-assessments-screen";
import { trackerPorts } from "../composition/tracker";
import { runController } from "./result";

export function loadAssessments() {
  return runController(
    () => getAssessmentsScreen(trackerPorts()),
    "Не удалось загрузить проверки",
  );
}
