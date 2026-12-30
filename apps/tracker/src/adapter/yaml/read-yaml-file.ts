import { readFileSync } from "node:fs";
import { parseTrackerYaml, type TrackerYamlDocument } from "./tracker-yaml";

export function readTrackerYamlFile(path: string): TrackerYamlDocument {
  return parseTrackerYaml(readFileSync(path, "utf8"));
}
