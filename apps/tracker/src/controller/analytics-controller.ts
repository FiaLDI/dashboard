import { getAnalyticsScreen } from "../application/usecase/get-analytics-screen";
import { trackerPorts } from "../composition/tracker";
import { runController } from "./result";

export function loadAnalytics() {
  return runController(
    () => getAnalyticsScreen(trackerPorts()),
    "Не удалось загрузить аналитику",
  );
}
