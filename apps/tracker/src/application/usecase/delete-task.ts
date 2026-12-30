import { NotFoundError } from "../../domain/errors";
import type { TaskId } from "../../domain/ids";
import type { TrackerPorts } from "./tracker-ports";

export async function deleteTask(
  ports: TrackerPorts,
  id: TaskId,
): Promise<void> {
  const existing = await ports.tasks.findById(id);
  if (!existing) {
    throw new NotFoundError("Task", "Задача не найдена");
  }
  await ports.tasks.delete(id);
}
