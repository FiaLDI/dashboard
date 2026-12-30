"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  submitChangePlanGrade,
  submitSaveMonthPlan,
  submitSaveSkillBudgets,
} from "@/controller/plan-actions";
import type { PlanMonthCard, PlanScreen } from "../../application/usecase/screen-models";
import { GRADE_LABELS, GRADES } from "../../domain/grade";
import { Icon } from "../svg/Icon";
import { PageChrome } from "./PageChrome";

function MonthEditor({
  month,
  onClose,
}: {
  month: PlanMonthCard;
  onClose: () => void;
}) {
  const router = useRouter();
  const [topic, setTopic] = useState(month.topic);
  const [hours, setHours] = useState(String(month.budgetHours));
  const [minutes, setMinutes] = useState(String(month.budgetRestMinutes));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData();
    form.set("year", String(month.year));
    form.set("month", String(month.month));
    form.set("topic", topic);
    form.set("hours", hours);
    form.set("minutes", minutes);
    const result = await submitSaveMonthPlan(form);
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <dialog open aria-labelledby="month-editor-title">
      <div className="between">
        <h2 id="month-editor-title">{month.label}</h2>
        <button type="button" className="square" aria-label="Закрыть" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <form className="stack" onSubmit={onSubmit}>
        <label>
          Тема месяца
          <input
            name="topic"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="Тему вводите сами"
          />
        </label>
        <div className="split">
          <label>
            Бюджет, ч
            <input
              name="hours"
              type="number"
              min={0}
              required
              value={hours}
              onChange={(event) => setHours(event.target.value)}
            />
          </label>
          <label>
            Бюджет, мин
            <input
              name="minutes"
              type="number"
              min={0}
              max={59}
              required
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
            />
          </label>
        </div>
        <p className="note">
          Сумма месяцев должна совпасть с общим бюджетом плана. Иначе сохранение
          будет отклонено.
        </p>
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

export function PlanView({ data }: { data: PlanScreen }) {
  const router = useRouter();
  const [editing, setEditing] = useState<PlanMonthCard | null>(null);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [startGrade, setStartGrade] = useState(data.startGrade);
  const [targetGrade, setTargetGrade] = useState(data.targetGrade);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [skillHours, setSkillHours] = useState(() =>
    Object.fromEntries(
      data.skills.map((skill) => [
        skill.id,
        { hours: String(skill.budgetHours), minutes: String(skill.budgetRestMinutes) },
      ]),
    ),
  );

  async function saveGrade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData();
    form.set("startGrade", startGrade);
    form.set("targetGrade", targetGrade);
    const result = await submitChangePlanGrade(form);
    setPending(false);
    if (!result.ok) {
      setGradeError(result.message);
      return;
    }
    setGradeOpen(false);
    router.refresh();
  }

  async function saveBudgets(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData();
    for (const skill of data.skills) {
      const draft = skillHours[skill.id];
      form.append("skillId", skill.id);
      form.append("hours", draft?.hours ?? "0");
      form.append("minutes", draft?.minutes ?? "0");
    }
    const result = await submitSaveSkillBudgets(form);
    setPending(false);
    if (!result.ok) {
      setBudgetError(result.message);
      return;
    }
    setBudgetOpen(false);
    router.refresh();
  }

  return (
    <PageChrome title={data.title} subtitle={data.subtitle}>
      <div className="stack">
        <div className="card">
          <div className="between wrap">
            <div>
              <h2>
                {data.startGradeLabel} → {data.targetGradeLabel}
              </h2>
              <p className="note">
                Общий бюджет {data.totalBudgetLabel}. Месяцы: {data.monthBudgetSumLabel}.
                Навыки: {data.skillBudgetSumLabel}. Грейд меняется только вручную.
              </p>
            </div>
            <div className="row">
              <button type="button" className="secondary" onClick={() => setGradeOpen(true)}>
                Изменить грейд
              </button>
              <button type="button" className="secondary" onClick={() => setBudgetOpen(true)}>
                Бюджеты навыков
              </button>
            </div>
          </div>
        </div>
        {data.months.map((month) => (
          <div className="card" key={`${month.year}-${month.month}`}>
            <div className="between wrap">
              <h2>
                {month.label}
                {month.topic ? ` · ${month.topic}` : ""}
              </h2>
              <div className="row">
                <button
                  type="button"
                  className="link"
                  onClick={() => setEditing(month)}
                >
                  Тема и бюджет
                </button>
                <Link className="link" href={`/calendar?date=${month.calendarDate}`}>
                  Календарь <Icon name="arrow" />
                </Link>
              </div>
            </div>
            <p className="note">
              {month.factLabel} из {month.budgetLabel} · задач в плане — {month.taskCount}
              {month.overrun ? " · перерасход" : ""}
            </p>
            <div className="track">
              <i style={{ width: `${month.percent}%` }} />
            </div>
          </div>
        ))}
      </div>
      {editing ? (
        <MonthEditor month={editing} onClose={() => setEditing(null)} />
      ) : null}
      {gradeOpen ? (
        <dialog open aria-labelledby="grade-editor-title">
          <div className="between">
            <h2 id="grade-editor-title">Грейд плана</h2>
            <button
              type="button"
              className="square"
              aria-label="Закрыть"
              onClick={() => setGradeOpen(false)}
            >
              <Icon name="close" />
            </button>
          </div>
          <form className="stack" onSubmit={saveGrade}>
            <label>
              Старт
              <select
                value={startGrade}
                onChange={(event) => setStartGrade(event.target.value as typeof startGrade)}
              >
                {GRADES.map((grade) => (
                  <option key={grade} value={grade}>
                    {GRADE_LABELS[grade]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Цель
              <select
                value={targetGrade}
                onChange={(event) =>
                  setTargetGrade(event.target.value as typeof targetGrade)
                }
              >
                {GRADES.map((grade) => (
                  <option key={grade} value={grade}>
                    {GRADE_LABELS[grade]}
                  </option>
                ))}
              </select>
            </label>
            {gradeError ? (
              <p className="form-error" role="alert">
                {gradeError}
              </p>
            ) : null}
            <div className="row dialog-actions">
              <button type="button" className="secondary" onClick={() => setGradeOpen(false)}>
                Отмена
              </button>
              <button type="submit" className="primary" disabled={pending}>
                Сохранить
              </button>
            </div>
          </form>
        </dialog>
      ) : null}
      {budgetOpen ? (
        <dialog open aria-labelledby="skill-budget-title">
          <div className="between">
            <h2 id="skill-budget-title">Бюджеты навыков</h2>
            <button
              type="button"
              className="square"
              aria-label="Закрыть"
              onClick={() => setBudgetOpen(false)}
            >
              <Icon name="close" />
            </button>
          </div>
          <form className="stack" onSubmit={saveBudgets}>
            <p className="note">
              Сумма бюджетов навыков должна совпасть с общим бюджетом {data.totalBudgetLabel}.
            </p>
            {data.skills.map((skill) => (
              <div className="split" key={skill.id}>
                <label>
                  {skill.name}, ч
                  <input
                    type="number"
                    min={0}
                    required
                    value={skillHours[skill.id]?.hours ?? "0"}
                    onChange={(event) =>
                      setSkillHours((current) => ({
                        ...current,
                        [skill.id]: {
                          hours: event.target.value,
                          minutes: current[skill.id]?.minutes ?? "0",
                        },
                      }))
                    }
                  />
                </label>
                <label>
                  мин
                  <input
                    type="number"
                    min={0}
                    max={59}
                    required
                    value={skillHours[skill.id]?.minutes ?? "0"}
                    onChange={(event) =>
                      setSkillHours((current) => ({
                        ...current,
                        [skill.id]: {
                          hours: current[skill.id]?.hours ?? "0",
                          minutes: event.target.value,
                        },
                      }))
                    }
                  />
                </label>
              </div>
            ))}
            {budgetError ? (
              <p className="form-error" role="alert">
                {budgetError}
              </p>
            ) : null}
            <div className="row dialog-actions">
              <button type="button" className="secondary" onClick={() => setBudgetOpen(false)}>
                Отмена
              </button>
              <button type="submit" className="primary" disabled={pending}>
                Сохранить
              </button>
            </div>
          </form>
        </dialog>
      ) : null}
    </PageChrome>
  );
}
