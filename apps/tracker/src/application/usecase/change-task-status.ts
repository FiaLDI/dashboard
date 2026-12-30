import { NotFoundError } from "../../domain/errors";
import type { TaskId } from "../../domain/ids";
import { assertTaskStatus, type Task } from "../../domain/task";
import type { TrackerPorts } from "./tracker-ports";

export async function changeTaskStatus(
  ports: TrackerPorts,
  id: TaskId,
  status: string,
): Promise<Task> {
  const existing = await ports.tasks.findById(id);
  if (!existing) {
    throw new NotFoundError("Task", "Задача не найдена");
  }
  return ports.tasks.update(id, { status: assertTaskStatus(status) });
}
