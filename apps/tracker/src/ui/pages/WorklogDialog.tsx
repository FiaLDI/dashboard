"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  submitCreateWorklog,
  submitUpdateWorklog,
} from "@/controller/task-actions";
import type { ListedWorklog } from "../../application/usecase/list-tasks";
import { splitHoursMinutes } from "../../domain/minutes";
import { Icon } from "../svg/Icon";
import {
  emptyWorklogForm,
  keepFormOnSaveError,
  type WorklogFormFields,
} from "./task-form-state";

export function WorklogDialog({
  open,
  taskId,
  taskTitle,
  worklog,
  defaultDate,
  onClose,
  onSaved,
}: {
  open: boolean;
  taskId: string;
  taskTitle: string;
  worklog: ListedWorklog | null;
  defaultDate: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [form, setForm] = useState<WorklogFormFields>(() => {
    if (!worklog) {
      return emptyWorklogForm(defaultDate);
    }
    const split = splitHoursMinutes(worklog.minutes);
    return {
      workedOn: worklog.workedOn,
      hours: String(split.hours),
      minutes: String(split.minutes),
      comment: worklog.comment,
    };
  });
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
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const data = new FormData();
    data.set("workedOn", form.workedOn);
    data.set("hours", form.hours);
    data.set("minutes", form.minutes);
    data.set("comment", form.comment);
    const result = worklog
      ? await submitUpdateWorklog(
          (() => {
            data.set("id", worklog.id);
            return data;
          })(),
        )
      : await submitCreateWorklog(
          (() => {
            data.set("taskId", taskId);
            return data;
          })(),
        );
    const next = keepFormOnSaveError(form, result);
    setForm(next.form);
    setError(next.error);
    setPending(false);
    if (next.saved) {
      onSaved();
    }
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
        <h2 id={titleId}>{worklog ? "Изменить время" : "Записать время"}</h2>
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
        <div className="split">
          <label>
            Дата работы
            <input
              name="workedOn"
              type="date"
              required
              value={form.workedOn}
              onChange={(event) =>
                setForm((current) => ({ ...current, workedOn: event.target.value }))
              }
            />
          </label>
          <div className="split">
            <label>
              Часы
              <input
                name="hours"
                type="number"
                inputMode="numeric"
                value={form.hours}
                onChange={(event) =>
                  setForm((current) => ({ ...current, hours: event.target.value }))
                }
              />
            </label>
            <label>
              Минуты
              <input
                name="minutes"
                type="number"
                inputMode="numeric"
                value={form.minutes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    minutes: event.target.value,
                  }))
                }
              />
            </label>
          </div>
        </div>
        <label>
          Комментарий
          <textarea
            name="comment"
            value={form.comment}
            onChange={(event) =>
              setForm((current) => ({ ...current, comment: event.target.value }))
            }
          />
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="primary" disabled={pending}>
          Сохранить
        </button>
      </form>
    </dialog>
  );
}
