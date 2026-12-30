export type TaskFormFields = {
  title: string;
  plannedOn: string;
  estimateMinutes: string;
  description: string;
  acceptanceCriteria: string;
  status: string;
  type: string;
  primarySkillId: string;
  extraSkillIds: string[];
  notes: string;
  result: string;
};

export type WorklogFormFields = {
  workedOn: string;
  hours: string;
  minutes: string;
  comment: string;
};

export type SaveOutcome<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export function emptyTaskForm(
  plannedOn: string,
  estimateMinutes = "60",
): TaskFormFields {
  return {
    title: "",
    plannedOn,
    estimateMinutes,
    description: "",
    acceptanceCriteria: "",
    status: "planned",
    type: "practice",
    primarySkillId: "",
    extraSkillIds: [],
    notes: "",
    result: "",
  };
}

export function emptyWorklogForm(workedOn: string): WorklogFormFields {
  return {
    workedOn,
    hours: "0",
    minutes: "30",
    comment: "",
  };
}

/** При ошибке сохранения незавершённые поля остаются как есть. */
export function keepFormOnSaveError<TForm, TData>(
  form: TForm,
  result: SaveOutcome<TData>,
): { form: TForm; error: string | null; saved: boolean } {
  if (!result.ok) {
    return { form, error: result.message, saved: false };
  }
  return { form, error: null, saved: true };
}
