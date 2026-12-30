import type { TrackerYamlDocument } from "../../adapter/yaml/tracker-yaml";
import { ValidationError } from "../../domain/errors";
import { importTrackerYaml, type ImportTrackerYamlResult } from "./import-tracker-yaml";
import { seedOrdinary } from "./seed-ordinary";
import type { TrackerPorts } from "./tracker-ports";

/**
 * Демо-seed: обычная структура плюс примеры из HTML.
 * Вызывающая сторона обязана открыть только тестовую или demo-базу.
 */
export async function seedDemo(
  ports: TrackerPorts,
  document: TrackerYamlDocument,
): Promise<ImportTrackerYamlResult> {
  if (document.demo !== true) {
    throw new ValidationError("Файл демо должен содержать demo: true");
  }
  await seedOrdinary(ports);
  return importTrackerYaml(ports, document);
}
