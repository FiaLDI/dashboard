import { getCalendarScreen } from "../application/usecase/get-calendar";
import { getOverviewScreen } from "../application/usecase/get-overview";
import { trackerClock, trackerPorts } from "../composition/tracker";
import { runController } from "./result";

export function loadOverview(date?: string) {
  return runController(
    () => getOverviewScreen(trackerPorts(), date, trackerClock()),
    "Не удалось загрузить обзор",
  );
}

export function loadCalendar(date?: string) {
  return runController(
    () => getCalendarScreen(trackerPorts(), date, trackerClock()),
    "Не удалось загрузить календарь",
  );
}
