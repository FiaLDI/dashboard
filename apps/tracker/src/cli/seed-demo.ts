import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { readTrackerYamlFile } from "../adapter/yaml";
import { seedDemo } from "../application/usecase/seed-demo";
import { cliPorts } from "./ports";
import { readDemoDatabaseUrl } from "./database-url";

config({ path: ".env" });
config({ path: "../../.env" });

const demoFile = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../demo/ascent-demo.yaml",
);

async function main(): Promise<void> {
  const url = readDemoDatabaseUrl();
  const document = readTrackerYamlFile(demoFile);
  const { db, ports } = cliPorts(url);
  try {
    const result = await seedDemo(ports, document);
    console.log(
      `seed:demo (${url}): задач создано ${result.createdTasks}, пропущено ${result.skippedTasks}.`,
    );
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
