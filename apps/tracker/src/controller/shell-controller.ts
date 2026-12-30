import { getShell } from "../application/usecase/get-shell";
import { trackerClock, trackerPorts } from "../composition/tracker";
import { runController } from "./result";

export function loadShell() {
  return runController(
    () => getShell(trackerPorts(), trackerClock()),
    "Не удалось загрузить оболочку",
  );
}

export { loadPlan } from "./plan-controller";
export { loadTasks } from "./task-controller";
export { loadCalendar, loadOverview } from "./board-controller";
export { loadSkills } from "./skills-controller";
export { loadAssessments } from "./assessments-controller";
export { loadAnalytics } from "./analytics-controller";
export { loadPullRequests } from "./pull-request-controller";
