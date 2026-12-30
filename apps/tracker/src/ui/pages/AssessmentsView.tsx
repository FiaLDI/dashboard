"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  submitPlanAssessment,
  submitRecordAssessment,
} from "@/controller/assessment-actions";
import type {
  AssessmentHistoryItem,
  AssessmentsScreen,
} from "../../application/usecase/screen-models";
import {
  ASSESSMENT_KIND_LABELS,
  ASSESSMENT_KINDS,
  type AssessmentCadence,
} from "../../domain/assessment";
import { SKILL_SCORE_LABELS, SKILL_SCORE_MAX, SKILL_SCORE_MIN } from "../../domain/grade";
import { EmptyState } from "../states/ScreenStates";
import { Icon } from "../svg/Icon";
import { PageChrome } from "./PageChrome";

const SCORES = Array.from(
  { length: SKILL_SCORE_MAX - SKILL_SCORE_MIN + 1 },
  (_, index) => (SKILL_SCORE_MIN + index) as keyof typeof SKILL_SCORE_LABELS,
);

type DialogMode = "plan" | "record";

function AssessmentDialog({
  data,
  mode,
  cadence,
  existing,
  onClose,
}: {
  data: AssessmentsScreen;
  mode: DialogMode;
  cadence: AssessmentCadence;
  existing: AssessmentHistoryItem | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [assessedOn, setAssessedOn] = useState(existing?.assessedOn ?? data.defaultDate);
  const [kind, setKind] = useState(existing?.kind ?? "question");
  const [prompt, setPrompt] = useState(existing?.prompt ?? "");
  const [outcome, setOutcome] = useState(existing?.outcome ?? "");
  const [evidence, setEvidence] = useState(existing?.evidence ?? "");
  const [taskId, setTaskId] = useState(existing?.taskId ?? "");
  const [skillId, setSkillId] = useState(
    existing?.results[0]?.skillId ?? data.skills[0]?.id ?? "",
  );
  const [score, setScore] = useState(String(existing?.results[0]?.score ?? 4));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData();
    if (existing) {
      form.set("assessmentId", existing.id);
    }
    form.set("assessedOn", assessedOn);
    form.set("kind", kind);
    form.set("cadence", existing?.cadence ?? cadence);
    form.set("prompt", prompt);
    form.set("taskId", taskId);
    const result =
      mode === "plan"
        ? await submitPlanAssessment(form)
        : await submitRecordAssessment(
            (() => {
              form.set("outcome", outcome);
              form.set("evidence", evidence);
              form.append("resultSkillId", skillId);
              form.append("resultScore", score);
              return form;
            })(),
          );
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <dialog open aria-labelledby="assessment-dialog-title">
      <div className="between">
        <h2 id="assessment-dialog-title">
          {mode === "plan" ? "Запланировать проверку" : "Записать результат"}
        </h2>
        <button type="button" className="square" aria-label="Закрыть" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <form className="stack" onSubmit={onSubmit}>
        <p className="note">
          Вопрос или тему вводите сами. Балл ставится только вручную по результату
          проверки.
        </p>
        <label>
          Дата
          <input
            type="date"
            required
            min={data.periodStartsOn}
            max={data.periodEndsOn}
            value={assessedOn}
            onChange={(event) => setAssessedOn(event.target.value)}
          />
        </label>
        <label>
          Тип
          <select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
            {ASSESSMENT_KINDS.map((item) => (
              <option key={item} value={item}>
                {ASSESSMENT_KIND_LABELS[item]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Вопрос или эксперимент
          <textarea
            required
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
          />
        </label>
        <label>
          Задача, необязательно
          <select value={taskId} onChange={(event) => setTaskId(event.target.value)}>
            <option value="">Без задачи</option>
            {data.tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.key} · {task.title}
              </option>
            ))}
          </select>
        </label>
        {mode === "record" ? (
          <>
            <label>
              Навык
              <select value={skillId} onChange={(event) => setSkillId(event.target.value)}>
                {data.skills.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Уровень
              <select value={score} onChange={(event) => setScore(event.target.value)}>
                {SCORES.map((item) => (
                  <option key={item} value={item}>
                    {item} · {SKILL_SCORE_LABELS[item]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Результат
              <textarea
                value={outcome}
                onChange={(event) => setOutcome(event.target.value)}
              />
            </label>
            <label>
              Доказательство
              <textarea
                value={evidence}
                onChange={(event) => setEvidence(event.target.value)}
              />
            </label>
          </>
        ) : null}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="row dialog-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="primary" disabled={pending}>
            Сохранить
          </button>
        </div>
      </form>
    </dialog>
  );
}

function AssessmentList({
  items,
  empty,
  onRecord,
}: {
  items: AssessmentHistoryItem[];
  empty: string;
  onRecord: (item: AssessmentHistoryItem) => void;
}) {
  if (items.length === 0) {
    return <EmptyState>{empty}</EmptyState>;
  }
  return (
    <>
      {items.map((item) => (
        <div className="task" key={item.id}>
          <div className="between wrap">
            <b>{item.prompt}</b>
            <small>{item.recorded ? "записана" : "запланирована"}</small>
          </div>
          <small>
            {item.assessedOn} · {item.kindLabel}
            {item.taskKey ? ` · ${item.taskKey}` : ""}
            {item.results
              .map((result) => ` · ${result.skillName} ${result.score}/7`)
              .join("")}
          </small>
          {item.outcome ? <p className="note">{item.outcome}</p> : null}
          {item.evidence ? <p className="note">{item.evidence}</p> : null}
          {!item.recorded ? (
            <button type="button" className="link" onClick={() => onRecord(item)}>
              Ввести результат
            </button>
          ) : null}
        </div>
      ))}
    </>
  );
}

export function AssessmentsView({ data }: { data: AssessmentsScreen }) {
  const [dialog, setDialog] = useState<{
    mode: DialogMode;
    cadence: AssessmentCadence;
    existing: AssessmentHistoryItem | null;
  } | null>(null);

  const history = useMemo(() => data.history, [data.history]);

  return (
    <PageChrome
      title={data.title}
      subtitle={data.subtitle}
      actionLabel="Проверка"
      onAction={() =>
        setDialog({ mode: "record", cadence: "adhoc", existing: null })
      }
    >
      <div className="grid">
        <div className="card">
          <h2>История проверок</h2>
          <p className="note">
            Оценка по шкале от 1 до 7. Уровень меняется только по результатам
            проверки.
          </p>
          <AssessmentList
            items={history}
            empty={data.emptyHistory}
            onRecord={(item) =>
              setDialog({ mode: "record", cadence: item.cadence, existing: item })
            }
          />
        </div>
        <div>
          <div className="card">
            <div className="between wrap">
              <h2>Ежемесячная проверка</h2>
              <button
                type="button"
                className="link"
                onClick={() =>
                  setDialog({ mode: "plan", cadence: "monthly", existing: null })
                }
              >
                Запланировать
              </button>
            </div>
            <AssessmentList
              items={data.monthly}
              empty={data.emptyMonthly}
              onRecord={(item) =>
                setDialog({ mode: "record", cadence: "monthly", existing: item })
              }
            />
          </div>
          <div className="card space">
            <div className="between wrap">
              <h2>Квартальное интервью</h2>
              <button
                type="button"
                className="link"
                onClick={() =>
                  setDialog({ mode: "plan", cadence: "quarterly", existing: null })
                }
              >
                Запланировать
              </button>
            </div>
            <AssessmentList
              items={data.quarterly}
              empty={data.emptyQuarterly}
              onRecord={(item) =>
                setDialog({ mode: "record", cadence: "quarterly", existing: item })
              }
            />
          </div>
        </div>
      </div>
      {dialog ? (
        <AssessmentDialog
          data={data}
          mode={dialog.mode}
          cadence={dialog.cadence}
          existing={dialog.existing}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </PageChrome>
  );
}
