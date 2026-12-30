"use client";

import type { BoardDay } from "../../application/usecase/load-board";

export function WeekStrip({
  days,
  onSelect,
  onDropTask,
}: {
  days: BoardDay[];
  onSelect: (date: string) => void;
  onDropTask: (taskId: string, date: string) => void;
}) {
  return (
    <div className="week">
      {days.map((day) => (
        <button
          key={day.date}
          type="button"
          disabled={!day.inPeriod}
          className={day.selected ? "selected" : ""}
          aria-pressed={day.selected}
          aria-label={`${day.weekday} ${day.dayNumber}`}
          onClick={() => onSelect(day.date)}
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
              onDropTask(taskId, day.date);
            }
          }}
        >
          <small>{day.weekday}</small>
          {day.dayNumber}
          <i style={{ opacity: day.hasTasks ? 1 : 0 }} />
        </button>
      ))}
    </div>
  );
}
