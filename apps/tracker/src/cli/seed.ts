import { config } from "dotenv";
import { seedOrdinary } from "../application/usecase/seed-ordinary";
import { cliPorts } from "./ports";
import { readOrdinaryDatabaseUrl } from "./database-url";

config({ path: ".env" });
config({ path: "../../.env" });

async function main(): Promise<void> {
  const url = readOrdinaryDatabaseUrl();
  const { db, ports } = cliPorts(url);
  try {
    const result = await seedOrdinary(ports);
    const tasks = await ports.tasks.list();
    console.log(
      `Обычный seed: план ${result.plan.startsOn}…${result.plan.endsOn}, дней создано ${result.createdDays}, уже было ${result.existingDays}, задач ${tasks.length}.`,
    );
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
