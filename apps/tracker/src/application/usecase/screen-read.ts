import { cache } from "react";
import type { Plan } from "../../domain/plan";
import { hasDemoData } from "./has-demo-data";
import type { TrackerPorts } from "./tracker-ports";

async function findPlanUncached(ports: TrackerPorts): Promise<Plan | null> {
  return ports.plans.findFirst();
}

async function demoPresentUncached(ports: TrackerPorts): Promise<boolean> {
  return hasDemoData(ports);
}

/** Один findFirst на объект ports внутри запроса Next. */
export const findPlan = cache(findPlanUncached);

/** Один признак демо на объект ports внутри запроса Next. */
export const demoPresent = cache(demoPresentUncached);
