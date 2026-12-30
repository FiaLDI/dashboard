import { describe, expect, it } from "vitest";
import {
  emptyTaskForm,
  emptyWorklogForm,
  keepFormOnSaveError,
} from "./task-form-state";

describe("форма задачи", () => {
  it("ошибка сохранения не очищает незавершённые поля", () => {
    const form = {
      ...emptyTaskForm("2027-01-01"),
      title: "Черновик названия",
      description: "Незаконченное описание",
      estimateMinutes: "0",
      notes: "заметка",
    };
    const next = keepFormOnSaveError(form, {
      ok: false,
      message: "Оценка должно быть целым положительным числом минут",
    });
    expect(next.saved).toBe(false);
    expect(next.error).toMatch(/положительным/);
    expect(next.form).toEqual(form);
    expect(next.form.title).toBe("Черновик названия");
    expect(next.form.description).toBe("Незаконченное описание");
    expect(next.form.estimateMinutes).toBe("0");
  });

  it("новая форма по умолчанию ставит тип practice", () => {
    expect(emptyTaskForm("2027-01-01").type).toBe("practice");
  });

  it("ошибка записи времени тоже оставляет часы, минуты и комментарий", () => {
    const form = {
      ...emptyWorklogForm("2027-03-11"),
      hours: "-1",
      minutes: "10",
      comment: "черновик",
    };
    const next = keepFormOnSaveError(form, {
      ok: false,
      message: "Отрицательное время недопустимо",
    });
    expect(next.form).toEqual(form);
    expect(next.saved).toBe(false);
  });
});
