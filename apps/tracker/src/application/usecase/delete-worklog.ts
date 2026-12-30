import { NotFoundError } from "../../domain/errors";
import type { WorklogId } from "../../domain/ids";
import type { TrackerPorts } from "./tracker-ports";

export async function deleteWorklog(
  ports: TrackerPorts,
  id: WorklogId,
): Promise<void> {
  const existing = await ports.worklogs.findById(id);
  if (!existing) {
    throw new NotFoundError("Worklog", "Запись времени не найдена");
  }
  await ports.worklogs.delete(id);
}
