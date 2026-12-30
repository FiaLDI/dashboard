"use server";

import { revalidatePath } from "next/cache";
import { getListedTask } from "../application/usecase/list-tasks";
import type { ListedTask } from "../application/usecase/list-tasks";
import { changeTaskStatus } from "../application/usecase/change-task-status";
import { createTask } from "../application/usecase/create-task";
import { createWorklog } from "../application/usecase/create-worklog";
import { deleteTask } from "../application/usecase/delete-task";
import { deleteWorklog } from "../application/usecase/delete-worklog";
import { moveTask } from "../application/usecase/move-task";
import { updateTask } from "../application/usecase/update-task";
import { updateWorklog } from "../application/usecase/update-worklog";
import { trackerPorts } from "../composition/tracker";
import {
  readInteger,
  readSkillId,
  readSkillIds,
  readString,
} from "./parse-form";
import type { ControllerResult } from "./result";

function fail(error: unknown, fallback: string): ControllerResult<never> {
  const message =
    error instanceof Error && error.message.trim() !== ""
      ? error.message
      : fallback;
  return { ok: false, message };
}

function refreshTasks() {
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/tasks");
  revalidatePath("/pull-requests");
}

export async function loadTaskCard(
  id: string,
): Promise<ControllerResult<ListedTask>> {
  try {
    const task = await getListedTask(trackerPorts(), id);
    if (!task) {
      return { ok: false, message: "Задача не найдена" };
    }
    return { ok: true, data: task };
  } catch (error) {
    return fail(error, "Не удалось загрузить задачу");
  }
}

export async function submitCreateTask(
  form: FormData,
): Promise<ControllerResult<{ key: string }>> {
  try {
    const task = await createTask(trackerPorts(), {
      title: readString(form, "title"),
      plannedOn: readString(form, "plannedOn"),
      estimateMinutes: readInteger(form, "estimateMinutes"),
      description: readString(form, "description"),
      acceptanceCriteria: readString(form, "acceptanceCriteria"),
      status: readString(form, "status") || "planned",
      type: readString(form, "type") || "practice",
      primarySkillId: readSkillId(form, "primarySkillId"),
      extraSkillIds: readSkillIds(form, "extraSkillIds"),
      notes: readString(form, "notes"),
      result: readString(form, "result"),
    });
    refreshTasks();
    return { ok: true, data: { key: task.key } };
  } catch (error) {
    return fail(error, "Не удалось создать задачу");
  }
}

export async function submitUpdateTask(
  form: FormData,
): Promise<ControllerResult<{ key: string }>> {
  try {
    const task = await updateTask(trackerPorts(), {
      id: readString(form, "id"),
      title: readString(form, "title"),
      plannedOn: readString(form, "plannedOn"),
      estimateMinutes: readInteger(form, "estimateMinutes"),
      description: readString(form, "description"),
      acceptanceCriteria: readString(form, "acceptanceCriteria"),
      status: readString(form, "status"),
      type: readString(form, "type"),
      primarySkillId: readSkillId(form, "primarySkillId"),
      extraSkillIds: readSkillIds(form, "extraSkillIds"),
      notes: readString(form, "notes"),
      result: readString(form, "result"),
    });
    refreshTasks();
    return { ok: true, data: { key: task.key } };
  } catch (error) {
    return fail(error, "Не удалось сохранить задачу");
  }
}

export async function submitDeleteTask(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const id = readString(form, "id");
    await deleteTask(trackerPorts(), id);
    refreshTasks();
    return { ok: true, data: { id } };
  } catch (error) {
    return fail(error, "Не удалось удалить задачу");
  }
}

export async function submitMoveTask(
  form: FormData,
): Promise<ControllerResult<{ id: string; plannedOn: string }>> {
  try {
    const task = await moveTask(trackerPorts(), {
      id: readString(form, "id"),
      plannedOn: readString(form, "plannedOn"),
    });
    refreshTasks();
    return {
      ok: true,
      data: { id: task.id, plannedOn: readString(form, "plannedOn") },
    };
  } catch (error) {
    return fail(error, "Не удалось перенести задачу");
  }
}

export async function submitChangeTaskStatus(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const id = readString(form, "id");
    await changeTaskStatus(trackerPorts(), id, readString(form, "status"));
    refreshTasks();
    return { ok: true, data: { id } };
  } catch (error) {
    return fail(error, "Не удалось изменить статус");
  }
}

export async function submitCreateWorklog(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const worklog = await createWorklog(trackerPorts(), {
      taskId: readString(form, "taskId"),
      workedOn: readString(form, "workedOn"),
      hours: readInteger(form, "hours"),
      minutes: readInteger(form, "minutes"),
      comment: readString(form, "comment"),
    });
    refreshTasks();
    return { ok: true, data: { id: worklog.id } };
  } catch (error) {
    return fail(error, "Не удалось записать время");
  }
}

export async function submitUpdateWorklog(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const worklog = await updateWorklog(trackerPorts(), {
      id: readString(form, "id"),
      workedOn: readString(form, "workedOn"),
      hours: readInteger(form, "hours"),
      minutes: readInteger(form, "minutes"),
      comment: readString(form, "comment"),
    });
    refreshTasks();
    return { ok: true, data: { id: worklog.id } };
  } catch (error) {
    return fail(error, "Не удалось сохранить время");
  }
}

export async function submitDeleteWorklog(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const id = readString(form, "id");
    await deleteWorklog(trackerPorts(), id);
    refreshTasks();
    return { ok: true, data: { id } };
  } catch (error) {
    return fail(error, "Не удалось удалить запись времени");
  }
}
