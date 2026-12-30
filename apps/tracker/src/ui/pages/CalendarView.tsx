"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitMoveTask } from "@/controller/task-actions";
import type { CalendarScreen } from "../../application/usecase/screen-models";
import { Icon } from "../svg/Icon";
import { boardDateHref } from "./board-navigation";
import { DayTasksCard } from "./DayTasksCard";
import { PageChrome } from "./PageChrome";
import { TaskDialog } from "./TaskDialog";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function CalendarView({ data }: { data: CalendarScreen }) {
  const router = useRouter();
  const [editorOpen, setEditorOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function selectDate(date: string) {
    router.push(boardDateHref("/calendar", date));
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
    router.refresh();
  }

  return (
    <PageChrome
      title={data.title}
      subtitle={data.subtitle}
      actionLabel="Новая задача"
      onAction={() => setEditorOpen(true)}
    >
      <div className="grid">
        <div className="card">
          <div className="between">
            <button
              type="button"
              className="square"
              title="Назад"
              aria-label="Предыдущий месяц"
              disabled={!data.canGoPrevMonth || !data.prevMonthDate}
              onClick={() => {
                if (data.prevMonthDate) {
                  selectDate(data.prevMonthDate);
                }
              }}
            >
              <Icon name="left" />
            </button>
            <h2>{data.monthLabel}</h2>
            <button
              type="button"
              className="square"
              title="Вперёд"
              aria-label="Следующий месяц"
              disabled={!data.canGoNextMonth || !data.nextMonthDate}
              onClick={() => {
                if (data.nextMonthDate) {
                  selectDate(data.nextMonthDate);
                }
              }}
            >
              <Icon name="right" />
            </button>
          </div>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="cal">
            {WEEKDAYS.map((label) => (
              <small key={label}>{label}</small>
            ))}
            {Array.from({ length: data.monthPad }, (_, index) => (
              <div key={`pad-${index}`} />
            ))}
            {data.monthDays.map((day) => (
              <button
                key={day.date}
                type="button"
                disabled={!day.inPeriod}
                className={day.selected ? "selected" : ""}
                aria-pressed={day.selected}
                aria-label={`${day.dayNumber}, выполнено ${day.doneCount} из ${day.taskCount}`}
                onClick={() => selectDate(day.date)}
                onDragOver={(event) => {
                  if (!day.inPeriod) {
                    return;
                  }
                  event.preventDefault();
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (!day.inPeriod) {
                    return;
                  }
                  const taskId = event.dataTransfer.getData("text/task-id");
                  if (taskId) {
                    void moveTo(taskId, day.date);
                  }
                }}
              >
                {day.dayNumber}
                <span>
                  {day.taskCount > 0 ? `${day.doneCount}/${day.taskCount}` : ""}
                </span>
              </button>
            ))}
          </div>
          <p className="note">
            В ячейках указано количество выполненных задач из запланированных.
            План дня {data.dayPlanLabel}, факт {data.dayFactLabel}.
          </p>
        </div>
        <DayTasksCard
          weekTitle={data.weekTitle}
          week={data.week}
          selectedDate={data.selectedDate}
          periodStartsOn={data.periodStartsOn}
          periodEndsOn={data.periodEndsOn}
          dayTasks={data.dayTasks}
          dayDoneCount={data.dayDoneCount}
          dayTaskCount={data.dayTaskCount}
          emptyDay={data.emptyDay}
          skills={data.listedSkills}
          extraSummary={`план ${data.dayPlanLabel}, факт ${data.dayFactLabel}`}
          onSelectDate={selectDate}
        />
      </div>
      <TaskDialog
        key={editorOpen ? "new" : "closed"}
        open={editorOpen}
        task={null}
        skills={data.listedSkills}
        defaultPlannedOn={data.selectedDate}
        periodStartsOn={data.periodStartsOn}
        periodEndsOn={data.periodEndsOn}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          setEditorOpen(false);
          router.refresh();
        }}
        onChanged={() => router.refresh()}
      />
    </PageChrome>
  );
}
