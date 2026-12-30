import { DEMO_DATE, DEMO_SIGNATURE_TITLE } from "../../domain/demo";
import type { TrackerPorts } from "./tracker-ports";

/** Демо-данные есть, если в плане лежит сигнатурная задача макета на 10 марта. */
export async function hasDemoData(ports: TrackerPorts): Promise<boolean> {
  const plan = await ports.plans.findFirst();
  if (!plan) {
    return false;
  }
  const day = await ports.planDays.findByPlanAndDate(plan.id, DEMO_DATE);
  if (!day) {
    return false;
  }
  return ports.tasks.existsTitleOnPlanDay(day.id, DEMO_SIGNATURE_TITLE);
}
