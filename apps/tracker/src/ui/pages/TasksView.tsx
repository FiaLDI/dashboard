"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  loadTaskCard,
  submitChangeTaskStatus,
  submitDeleteTask,
} from "@/controller/task-actions";
import type { ListedTask } from "../../application/usecase/list-tasks";
import { filterTasks } from "../../application/usecase/filter-tasks";
import type { TasksScreen } from "../../application/usecase/screen-models";
import { formatHoursMinutes } from "../../domain/minutes";
import {
  nextToggledStatus,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
  TASK_TYPES,
  type TaskStatus,
  type TaskType,
} from "../../domain/task";
import { EmptyState } from "../states/ScreenStates";
import { Icon } from "../svg/Icon";
import { ConfirmDialog } from "./ConfirmDialog";
import { PageChrome } from "./PageChrome";
import { TaskDialog } from "./TaskDialog";
import { TaskSearchField } from "./TaskSearchField";
import { WorklogDialog } from "./WorklogDialog";

function formatDay(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year ?? 2027, (month ?? 1) - 1, day ?? 1, 12)).toLocaleDateString(
    "ru",
    { day: "numeric", month: "long", timeZone: "UTC" },
  );
}

export function TasksView({
  data,
  initialCard = null,
}: {
  data: TasksScreen;
  initialCard?: ListedTask | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<TaskStatus | "all">("all");
  const [type, setType] = useState<TaskType | "all">("all");
  const [editorOpen, setEditorOpen] = useState(Boolean(initialCard));
  const [editingCard, setEditingCard] = useState<ListedTask | null>(initialCard);
  const [logTaskId, setLogTaskId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const visible = useMemo(
    () => filterTasks(data.tasks, query, status, type),
    [data.tasks, query, status, type],
  );
  const logging = data.tasks.find((task) => task.id === logTaskId) ?? null;
  const deleting = data.tasks.find((task) => task.id === deleteId) ?? null;

  function refresh() {
    router.refresh();
  }

  async function openTask(id: string | null) {
    if (!id) {
      setEditingCard(null);
      setEditorOpen(true);
      return;
    }
    const result = await loadTaskCard(id);
    if (!result.ok) {
      setStatusError(result.message);
      return;
    }
    setStatusError(null);
    setEditingCard(result.data);
    setEditorOpen(true);
  }

  return (
    <PageChrome
      title={data.title}
      subtitle={data.subtitle}
      actionLabel="Новая задача"
      onAction={() => {
        void openTask(null);
      }}
    >
      <div className="card">
        <div className="row" style={{ marginBottom: 18 }}>
          <TaskSearchField
            placeholder={data.searchPlaceholder}
            value={query}
            onChange={setQuery}
          />
          <select
            aria-label="Тип"
            value={type}
            onChange={(event) =>
              setType(event.target.value as TaskType | "all")
            }
            style={{ width: "22%" }}
          >
            <option value="all">Все типы</option>
            {TASK_TYPES.map((item) => (
              <option key={item} value={item}>
                {TASK_TYPE_LABELS[item]}
              </option>
            ))}
          </select>
          <select
            aria-label="Статус"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as TaskStatus | "all")
            }
            style={{ width: "22%" }}
          >
            <option value="all">Все статусы</option>
            <option value="planned">В плане</option>
            <option value="in_progress">В работе</option>
            <option value="done">Выполнена</option>
          </select>
        </div>
        {statusError ? (
          <p className="form-error" role="alert">
            {statusError}
          </p>
        ) : null}
        {visible.length === 0 ? (
          <EmptyState>
            {data.tasks.length === 0 ? data.empty : "Ничего не найдено"}
          </EmptyState>
        ) : (
          visible.map((task) => (
            <div key={task.id} className="row task">
              <button
                type="button"
                className={`check ${task.status === "done" ? "done" : ""} ${task.status === "in_progress" ? "doing" : ""}`}
                aria-label={`Изменить статус ${task.key}`}
                onClick={() => {
                  const form = new FormData();
                  form.set("id", task.id);
                  form.set("status", nextToggledStatus(task.status));
                  void submitChangeTaskStatus(form).then((result) => {
                    if (!result.ok) {
                      setStatusError(result.message);
                      return;
                    }
                    setStatusError(null);
                    refresh();
                  });
                }}
              >
                {task.status === "done" ? <Icon name="ok" /> : null}
              </button>
              <button
                type="button"
                className="grow"
                onClick={() => {
                  void openTask(task.id);
                }}
              >
                <b>{task.title}</b>
                <small>
                  {task.key} · {formatDay(task.plannedOn)}
                  {task.primarySkillName ? ` · ${task.primarySkillName}` : ""}
                  {` · ${formatHoursMinutes(task.estimateMinutes)}`}
                  {` · ${TASK_TYPE_LABELS[task.type]}`}
                  {` · ${TASK_STATUS_LABELS[task.status]}`}
                </small>
              </button>
              <button
                type="button"
                className="square"
                title="Записать время"
                aria-label={`Записать время ${task.key}`}
                onClick={() => setLogTaskId(task.id)}
              >
                <Icon name="clock" />
              </button>
              <button
                type="button"
                className="link"
                onClick={() => setDeleteId(task.id)}
              >
                Удалить
              </button>
            </div>
          ))
        )}
      </div>
      <TaskDialog
        key={editorOpen ? (editingCard?.id ?? "new") : "closed"}
        open={editorOpen}
        task={editingCard}
        skills={data.skills}
        defaultPlannedOn={data.defaultPlannedOn}
        periodStartsOn={data.periodStartsOn}
        periodEndsOn={data.periodEndsOn}
        onClose={() => {
          setEditorOpen(false);
          setEditingCard(null);
        }}
        onSaved={() => {
          setEditorOpen(false);
          setEditingCard(null);
          refresh();
        }}
        onChanged={refresh}
      />
      {logging ? (
        <WorklogDialog
          key={logTaskId ?? "closed"}
          open={Boolean(logging)}
          taskId={logging.id}
          taskTitle={logging.title}
          worklog={null}
          defaultDate={logging.plannedOn}
          onClose={() => setLogTaskId(null)}
          onSaved={() => {
            setLogTaskId(null);
            refresh();
          }}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить задачу"
        message={
          deleting
            ? `Удалить задачу ${deleting.key} «${deleting.title}»?`
            : ""
        }
        confirmLabel="Удалить"
        pending={deletePending}
        error={deleteError}
        onClose={() => {
          setDeleteId(null);
          setDeleteError(null);
        }}
        onConfirm={() => {
          if (!deleting) {
            return;
          }
          setDeletePending(true);
          const form = new FormData();
          form.set("id", deleting.id);
          void submitDeleteTask(form).then((result) => {
            setDeletePending(false);
            if (!result.ok) {
              setDeleteError(result.message);
              return;
            }
            setDeleteId(null);
            refresh();
          });
        }}
      />
    </PageChrome>
  );
}
