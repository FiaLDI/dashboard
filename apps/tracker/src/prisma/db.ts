import { config } from "dotenv";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./contract.d.js";
import contractJson from "./contract.json" with { type: "json" };

config({ path: ".env" });
config({ path: "../../.env" });

export const contract = contractFromJson<Contract>(contractJson);

export function createTrackerDb(url: string) {
  return postgres({
    contract,
    url,
  });
}

export const db = createTrackerDb(process.env["DATABASE_URL"]!);

export type TrackerDb = ReturnType<typeof createTrackerDb>;
export type TrackerTx = Parameters<Parameters<TrackerDb["transaction"]>[0]>[0];
export type TrackerOrm = TrackerDb | TrackerTx;
