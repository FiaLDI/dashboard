"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  submitCreateTask,
  submitDeleteWorklog,
  submitUpdateTask,
} from "@/controller/task-actions";
import type { ListedTask } from "../../application/usecase/list-tasks";
import { formatHoursMinutes } from "../../domain/minutes";
import {
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  TASK_TYPE_LABELS,
  TASK_TYPES,
} from "../../domain/task";
import { Icon } from "../svg/Icon";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  emptyTaskForm,
  keepFormOnSaveError,
  type TaskFormFields,
} from "./task-form-state";
import { TaskPullRequests } from "./TaskPullRequests";
import { WorklogDialog } from "./WorklogDialog";

function fieldsFromTask(task: ListedTask): TaskFormFields {
  return {
    title: task.title,
    plannedOn: task.plannedOn,
    estimateMinutes: String(task.estimateMinutes),
    description: task.description,
    acceptanceCriteria: task.acceptanceCriteria,
    status: task.status,
    type: task.type,
    primarySkillId: task.primarySkillId ?? "",
    extraSkillIds: task.extraSkillIds,
    notes: task.notes,
    result: task.result,
  };
}

export function TaskDialog({
  open,
  task,
  skills,
  defaultPlannedOn,
  periodStartsOn,
  periodEndsOn,
  onClose,
  onSaved,
  onChanged,
}: {
  open: boolean;
  task: ListedTask | null;
  skills: Array<{ id: string; name: string }>;
  defaultPlannedOn: string;
  periodStartsOn: string;
  periodEndsOn: string;
  onClose: () => void;
  onSaved: () => void;
  onChanged: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [form, setForm] = useState<TaskFormFields>(() =>
    task ? fieldsFromTask(task) : emptyTaskForm(defaultPlannedOn),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [worklogOpen, setWorklogOpen] = useState(false);
  const [editingWorklogId, setEditingWorklogId] = useState<string | null>(null);
  const [deleteWorklogId, setDeleteWorklogId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      previousFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function patch<K extends keyof TaskFormFields>(key: K, value: TaskFormFields[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const data = new FormData();
    if (task) {
      data.set("id", task.id);
    }
    data.set("title", form.title);
    data.set("plannedOn", form.plannedOn);
    data.set("estimateMinutes", form.estimateMinutes);
    data.set("description", form.description);
    data.set("acceptanceCriteria", form.acceptanceCriteria);
    data.set("status", form.status);
    data.set("type", form.type);
    data.set("primarySkillId", form.primarySkillId);
    data.set("notes", form.notes);
    data.set("result", form.result);
    for (const skillId of form.extraSkillIds) {
      data.append("extraSkillIds", skillId);
    }
    const result = task
      ? await submitUpdateTask(data)
      : await submitCreateTask(data);
    const next = keepFormOnSaveError(form, result);
    setForm(next.form);
    setError(next.error);
    setPending(false);
    if (next.saved) {
      onSaved();
    }
  }

  const editingWorklog =
    task?.worklogs.find((item) => item.id === editingWorklogId) ?? null;
  const deletingWorklog =
    task?.worklogs.find((item) => item.id === deleteWorklogId) ?? null;

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => {
          onClose();
          queueMicrotask(() => previousFocus.current?.focus());
        }}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
      >
        <div className="between">
          <h2 id={titleId}>{task ? task.key : "Новая задача"}</h2>
          <button
            type="button"
            className="square"
            aria-label="Закрыть"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        <form className="stack" onSubmit={onSubmit}>
          <label>
            Название
            <input
              name="title"
              required
              maxLength={130}
              value={form.title}
              onChange={(event) => patch("title", event.target.value)}
            />
          </label>
          <div className="split">
            <label>
              Дата
              <input
                name="plannedOn"
                type="date"
                required
                min={periodStartsOn}
                max={periodEndsOn}
                value={form.plannedOn}
                onChange={(event) => patch("plannedOn", event.target.value)}
              />
            </label>
            <label>
              План, мин
              <input
                name="estimateMinutes"
                type="number"
                inputMode="numeric"
                value={form.estimateMinutes}
                onChange={(event) => patch("estimateMinutes", event.target.value)}
              />
            </label>
          </div>
          <label>
            Описание
            <textarea
              name="description"
              value={form.description}
              onChange={(event) => patch("description", event.target.value)}
            />
          </label>
          <label>
            Критерии приёмки
            <textarea
              name="acceptanceCriteria"
              value={form.acceptanceCriteria}
              onChange={(event) =>
                patch("acceptanceCriteria", event.target.value)
              }
            />
          </label>
          <label>
            Основная компетенция
            <select
              name="primarySkillId"
              value={form.primarySkillId}
              onChange={(event) => patch("primarySkillId", event.target.value)}
            >
              <option value="">Не указана</option>
              {skills.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </select>
          </label>
          {skills.length > 0 ? (
            <fieldset className="skill-tags">
              <legend>Дополнительные компетенции</legend>
              {skills.map((skill) => (
                <label key={skill.id} className="check-line">
                  <input
                    type="checkbox"
                    checked={form.extraSkillIds.includes(skill.id)}
                    onChange={(event) => {
                      const next = event.target.checked
                        ? [...form.extraSkillIds, skill.id]
                        : form.extraSkillIds.filter((id) => id !== skill.id);
                      patch("extraSkillIds", next);
                    }}
                  />
                  {skill.name}
                </label>
              ))}
            </fieldset>
          ) : null}
          <div className="split">
            <label>
              Тип
              <select
                name="type"
                value={form.type}
                onChange={(event) => patch("type", event.target.value)}
              >
                {TASK_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {TASK_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Статус
              <select
                name="status"
                value={form.status}
                onChange={(event) => patch("status", event.target.value)}
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {TASK_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Заметки
            <textarea
              name="notes"
              value={form.notes}
              onChange={(event) => patch("notes", event.target.value)}
            />
          </label>
          <label>
            Результат
            <textarea
              name="result"
              value={form.result}
              onChange={(event) => patch("result", event.target.value)}
            />
          </label>
          {task ? (
            <div>
              <b>Учёт времени</b>
              {task.worklogs.length === 0 ? (
                <p className="note">Записей времени пока нет</p>
              ) : (
                task.worklogs.map((worklog) => (
                  <div key={worklog.id} className="between worklog-row">
                    <small>
                      {worklog.workedOn} · {formatHoursMinutes(worklog.minutes)}
                      {worklog.comment ? ` · ${worklog.comment}` : ""}
                    </small>
                    <div className="row">
                      <button
                        type="button"
                        className="link"
                        onClick={() => {
                          setEditingWorklogId(worklog.id);
                          setWorklogOpen(true);
                        }}
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="link"
                        onClick={() => setDeleteWorklogId(worklog.id)}
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                ))
              )}
              <button
                type="button"
                className="link"
                onClick={() => {
                  setEditingWorklogId(null);
                  setWorklogOpen(true);
                }}
              >
                + Записать время
              </button>
            </div>
          ) : null}
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="primary" disabled={pending}>
            Сохранить
          </button>
        </form>
        {task ? (
          <TaskPullRequests
            taskId={task.id}
            pullRequests={task.pullRequests}
            onChanged={onChanged}
          />
        ) : null}
      </dialog>
      {task ? (
        <WorklogDialog
          key={worklogOpen ? (editingWorklogId ?? "new") : "closed"}
          open={worklogOpen}
          taskId={task.id}
          taskTitle={task.title}
          worklog={editingWorklog}
          defaultDate={task.plannedOn}
          onClose={() => setWorklogOpen(false)}
          onSaved={() => {
            setWorklogOpen(false);
            onChanged();
          }}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(deletingWorklog)}
        title="Удалить запись времени"
        message={
          deletingWorklog
            ? `Удалить ${formatHoursMinutes(deletingWorklog.minutes)} за ${deletingWorklog.workedOn}?`
            : ""
        }
        confirmLabel="Удалить"
        pending={deletePending}
        error={deleteError}
        onClose={() => {
          setDeleteWorklogId(null);
          setDeleteError(null);
        }}
        onConfirm={() => {
          if (!deletingWorklog) {
            return;
          }
          setDeletePending(true);
          const data = new FormData();
          data.set("id", deletingWorklog.id);
          void submitDeleteWorklog(data).then((result) => {
            setDeletePending(false);
            if (!result.ok) {
              setDeleteError(result.message);
              return;
            }
            setDeleteWorklogId(null);
            onChanged();
          });
        }}
      />
    </>
  );
}
