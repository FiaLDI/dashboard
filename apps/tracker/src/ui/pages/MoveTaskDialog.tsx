"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { submitMoveTask } from "@/controller/task-actions";
import { Icon } from "../svg/Icon";

export function MoveTaskDialog({
  open,
  taskId,
  taskKey,
  taskTitle,
  plannedOn,
  periodStartsOn,
  periodEndsOn,
  onClose,
  onMoved,
}: {
  open: boolean;
  taskId: string;
  taskKey: string;
  taskTitle: string;
  plannedOn: string;
  periodStartsOn: string;
  periodEndsOn: string;
  onClose: () => void;
  onMoved: (plannedOn: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [date, setDate] = useState(plannedOn);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
      setDate(plannedOn);
      setError(null);
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, plannedOn]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData();
    form.set("id", taskId);
    form.set("plannedOn", date);
    const result = await submitMoveTask(form);
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onMoved(date);
  }

  return (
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
        <h2 id={titleId}>Перенести {taskKey}</h2>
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
        <b>{taskTitle}</b>
        <label>
          Новая дата
          <input
            name="plannedOn"
            type="date"
            required
            min={periodStartsOn}
            max={periodEndsOn}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="primary" disabled={pending}>
          Перенести
        </button>
      </form>
    </dialog>
  );
}
