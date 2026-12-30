import { ordinaryInterfaceDate, todayInTimeZone } from "../../domain/clock";
import { DEFAULT_PLAN } from "../../domain/plan";
import type { Clock } from "../../port/clock";
import { demoPresent, findPlan } from "./screen-read";
import { formatLongDate, formatPeriodLabel } from "./load-board";
import type { ShellContext } from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

export async function getShell(
  ports: TrackerPorts,
  clock: Clock,
): Promise<ShellContext> {
  const plan = await findPlan(ports);
  const startsOn = plan?.startsOn ?? DEFAULT_PLAN.startsOn;
  const endsOn = plan?.endsOn ?? DEFAULT_PLAN.endsOn;
  const timeZone = plan?.timeZone ?? DEFAULT_PLAN.timeZone;
  const today = todayInTimeZone(timeZone, clock.now());
  const demo = await demoPresent(ports);
  const interfaceDate = ordinaryInterfaceDate(today, startsOn, endsOn);

  return {
    profileName: "Леонид",
    profileRole: "Software Engineer",
    profileInitials: "ЛС",
    periodLabel: formatPeriodLabel(startsOn, endsOn),
    interfaceDate,
    interfaceDateLabel: formatLongDate(interfaceDate),
    periodStartsOn: startsOn,
    periodEndsOn: endsOn,
    demoPresent: demo,
    demoDate: "2027-03-10",
  };
}
