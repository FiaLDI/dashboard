import { resolve } from "node:path";
import { config } from "dotenv";
import { readTrackerYamlFile } from "../adapter/yaml";
import { importTrackerYaml } from "../application/usecase/import-tracker-yaml";
import { cliPorts } from "./ports";
import { assertProjectPostgres, databaseName } from "./database-url";

config({ path: ".env" });
config({ path: "../../.env" });

async function main(): Promise<void> {
  const fileArg = process.argv[2];
  if (!fileArg) {
    throw new Error("Укажите путь к YAML: pnpm --filter tracker import:yaml -- file.yaml");
  }
  const url = process.env["DATABASE_URL"];
  if (!url) {
    throw new Error("Не задан DATABASE_URL");
  }
  assertProjectPostgres(url);
  const document = readTrackerYamlFile(resolve(fileArg));
  if (document.demo === true && databaseName(url) === "ascent") {
    throw new Error("Демо-YAML нельзя импортировать в обычную базу ascent.");
  }
  const { db, ports } = cliPorts(url);
  try {
    const result = await importTrackerYaml(ports, document);
    console.log(
      `Импорт YAML: задач создано ${result.createdTasks}, пропущено ${result.skippedTasks}.`,
    );
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
