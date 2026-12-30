import { getPullRequestsScreen } from "../application/usecase/get-pull-requests-screen";
import { trackerPorts } from "../composition/tracker";
import { runController } from "./result";

export function loadPullRequests() {
  return runController(
    () => getPullRequestsScreen(trackerPorts()),
    "Не удалось загрузить pull requests",
  );
}
