import { getPlanScreen } from "../application/usecase/get-plan-screen";
import { trackerPorts } from "../composition/tracker";
import { runController } from "./result";

export function loadPlan() {
  return runController(
    () => getPlanScreen(trackerPorts()),
    "Не удалось загрузить план развития",
  );
}
