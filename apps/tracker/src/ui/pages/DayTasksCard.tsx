"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  submitChangeTaskStatus,
  submitMoveTask,
} from "@/controller/task-actions";
import type { BoardDay } from "../../application/usecase/load-board";
import type { ListedTask } from "../../application/usecase/list-tasks";
import { addCalendarDays, clampCalendarDate } from "../../domain/calendar-date";
import { formatHoursMinutes } from "../../domain/minutes";
import { nextToggledStatus, TASK_TYPE_LABELS } from "../../domain/task";
import { EmptyState } from "../states/ScreenStates";
import { Icon } from "../svg/Icon";
import { keyboardMoveTarget } from "./board-navigation";
import { MoveTaskDialog } from "./MoveTaskDialog";
import { TaskDialog } from "./TaskDialog";
import { WeekStrip } from "./WeekStrip";
import { WorklogDialog } from "./WorklogDialog";

export function DayTasksCard({
  weekTitle,
  week,
  selectedDate,
  periodStartsOn,
  periodEndsOn,
  dayTasks,
  dayDoneCount,
  dayTaskCount,
  emptyDay,
  skills,
  extraSummary,
  onSelectDate,
}: {
  weekTitle: string;
  week: BoardDay[];
  selectedDate: string;
  periodStartsOn: string;
  periodEndsOn: string;
  dayTasks: ListedTask[];
  dayDoneCount: number;
  dayTaskCount: number;
  emptyDay: string;
  skills: Array<{ id: string; name: string }>;
  extraSummary?: string;
  onSelectDate: (date: string) => void;
}) {
  const router = useRouter();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [logTaskId, setLogTaskId] = useState<string | null>(null);
  const [moveTaskId, setMoveTaskId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const editing = dayTasks.find((task) => task.id === editingId) ?? null;
  const logging = dayTasks.find((task) => task.id === logTaskId) ?? null;
  const moving = dayTasks.find((task) => task.id === moveTaskId) ?? null;

  function refresh() {
    router.refresh();
  }

  async function moveTo(taskId: string, plannedOn: string) {
    const form = new FormData();
    form.set("id", taskId);
    form.set("plannedOn", plannedOn);
    const result = await submitMoveTask(form);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    refresh();
  }

  return (
    <div className="card day-slot overview-day">
      <div className="between">
        <h2>{weekTitle}</h2>
        <div className="row">
          <button
            type="button"
            className="square"
            title="Назад"
            aria-label="Предыдущая неделя"
            onClick={() =>
              onSelectDate(
                clampCalendarDate(
                  addCalendarDays(selectedDate, -7),
                  periodStartsOn,
                  periodEndsOn,
                ),
              )
            }
          >
            <Icon name="left" />
          </button>
          <button
            type="button"
            className="square"
            title="Вперёд"
            aria-label="Следующая неделя"
            onClick={() =>
              onSelectDate(
                clampCalendarDate(
                  addCalendarDays(selectedDate, 7),
                  periodStartsOn,
                  periodEndsOn,
                ),
              )
            }
          >
            <Icon name="right" />
          </button>
        </div>
      </div>
      <WeekStrip
        days={week}
        onSelect={onSelectDate}
        onDropTask={(taskId, date) => {
          void moveTo(taskId, date);
        }}
      />
      <div className="between" style={{ marginBottom: 13 }}>
        <h2>Задачи на день</h2>
        <small>
          {dayDoneCount} из {dayTaskCount} выполнено
          {extraSummary ? ` · ${extraSummary}` : ""}
        </small>
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {dayTasks.length === 0 ? (
        <EmptyState>{emptyDay}</EmptyState>
      ) : (
        dayTasks.map((task) => (
          <div
            key={task.id}
            className="row task"
            draggable
            tabIndex={0}
            aria-label={`${task.key} ${task.title}. Стрелки переносят задачу на соседний день`}
            onDragStart={(event) => {
              event.dataTransfer.setData("text/task-id", task.id);
              event.dataTransfer.effectAllowed = "move";
            }}
            onKeyDown={(event) => {
              const next = keyboardMoveTarget(
                task.plannedOn,
                event.key,
                periodStartsOn,
                periodEndsOn,
              );
              if (!next) {
                return;
              }
              event.preventDefault();
              void moveTo(task.id, next);
            }}
          >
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
                    setError(result.message);
                    return;
                  }
                  setError(null);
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
                setEditingId(task.id);
                setEditorOpen(true);
              }}
            >
              <b>{task.title}</b>
              <small>
                {task.key}
                {task.primarySkillName ? ` · ${task.primarySkillName}` : ""}
                {` · ${TASK_TYPE_LABELS[task.type]}`}
                {` · ${formatHoursMinutes(task.estimateMinutes)}`}
              </small>
            </button>
            {task.pullRequests[0] ? (
              <span className="pr">
                <Icon name="pr" />#{task.pullRequests[0].number}
                {task.pullRequests.length > 1
                  ? ` +${task.pullRequests.length - 1}`
                  : ""}
              </span>
            ) : null}
            <button
              type="button"
              className="link"
              onClick={() => setMoveTaskId(task.id)}
            >
              Перенести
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
          </div>
        ))
      )}
      <TaskDialog
        key={editorOpen ? (editingId ?? "new") : "closed"}
        open={editorOpen}
        task={editing}
        skills={skills}
        defaultPlannedOn={selectedDate}
        periodStartsOn={periodStartsOn}
        periodEndsOn={periodEndsOn}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          setEditorOpen(false);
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
          defaultDate={selectedDate}
          onClose={() => setLogTaskId(null)}
          onSaved={() => {
            setLogTaskId(null);
            refresh();
          }}
        />
      ) : null}
      {moving ? (
        <MoveTaskDialog
          key={moveTaskId ?? "closed"}
          open={Boolean(moving)}
          taskId={moving.id}
          taskKey={moving.key}
          taskTitle={moving.title}
          plannedOn={moving.plannedOn}
          periodStartsOn={periodStartsOn}
          periodEndsOn={periodEndsOn}
          onClose={() => setMoveTaskId(null)}
          onMoved={() => {
            setMoveTaskId(null);
            refresh();
          }}
        />
      ) : null}
    </div>
  );
}
