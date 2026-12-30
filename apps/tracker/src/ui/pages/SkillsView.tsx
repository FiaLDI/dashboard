"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { submitUpdateSkill } from "@/controller/skills-actions";
import type { SkillsScreen } from "../../application/usecase/screen-models";
import { SKILL_SCORE_LABELS, SKILL_SCORE_MAX, SKILL_SCORE_MIN } from "../../domain/grade";
import { EmptyState } from "../states/ScreenStates";
import { Icon } from "../svg/Icon";
import { PageChrome } from "./PageChrome";

const SCORES = Array.from(
  { length: SKILL_SCORE_MAX - SKILL_SCORE_MIN + 1 },
  (_, index) => (SKILL_SCORE_MIN + index) as keyof typeof SKILL_SCORE_LABELS,
);

export function SkillsView({ data }: { data: SkillsScreen }) {
  const router = useRouter();
  const selected =
    data.skills.find((skill) => skill.id === data.selectedSkillId) ?? data.skills[0] ?? null;
  const [editing, setEditing] = useState(false);
  const [startScore, setStartScore] = useState(String(selected?.startScore ?? 1));
  const [targetScore, setTargetScore] = useState(String(selected?.targetScore ?? 1));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function selectSkill(id: string) {
    router.push(`/skills?skill=${id}`);
  }

  async function saveSkill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) {
      return;
    }
    setPending(true);
    const form = new FormData();
    form.set("id", selected.id);
    form.set("startScore", startScore);
    form.set("targetScore", targetScore);
    const result = await submitUpdateSkill(form);
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  return (
    <PageChrome title={data.title} subtitle={data.subtitle}>
      <div className="grid">
        <div className="card">
          <div className="between">
            <h2>Компетенции</h2>
            <small>Старт / сейчас / цель</small>
          </div>
          {data.skills.length === 0 ? (
            <EmptyState>{data.emptySkills}</EmptyState>
          ) : (
            data.skills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                className="row skill skill-pick"
                style={{ "--c": skill.color } as CSSProperties}
                onClick={() => selectSkill(skill.id)}
              >
                <span className="tile">
                  <Icon name={skill.icon} />
                </span>
                <div className="grow">
                  <div className="between">
                    <b>{skill.name}</b>
                    <small>
                      {skill.startScore} /{" "}
                      <b style={{ color: "var(--ink)" }}>{skill.currentScore}</b> /{" "}
                      {skill.targetScore}
                    </small>
                  </div>
                  <div className="track">
                    <i
                      style={{
                        width: `${Math.min(100, (skill.currentScore / skill.targetScore) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
        <div className="card">
          {selected ? (
            <>
              <div className="between wrap">
                <h2>{selected.name}</h2>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setStartScore(String(selected.startScore));
                    setTargetScore(String(selected.targetScore));
                    setError(null);
                    setEditing(true);
                  }}
                >
                  Старт и цель
                </button>
              </div>
              <p className="note">
                Старт {selected.startScore} · {selected.startLabel}. Сейчас{" "}
                {selected.currentScore} · {selected.currentLabel}. Цель {selected.targetScore}{" "}
                · {selected.targetLabel}. Бюджет {selected.budgetLabel}. Текущий балл —
                последняя проверка, иначе старт. Часы, PR и закрытые задачи его не меняют.
              </p>
              <h2>История проверок</h2>
              {selected.history.length === 0 ? (
                <EmptyState>{data.emptyHistory}</EmptyState>
              ) : (
                selected.history.map((item) => (
                  <div className="task" key={item.assessmentId}>
                    <div className="between">
                      <b>{item.prompt}</b>
                      <b>
                        {item.score} / 7
                      </b>
                    </div>
                    <small>
                      {item.assessedOn}
                      {item.taskKey ? ` · ${item.taskKey}` : ""}
                      {item.outcome ? ` · ${item.outcome}` : ""}
                      {item.evidence ? ` · ${item.evidence}` : ""}
                    </small>
                  </div>
                ))
              )}
              <h2 className="space">Связанные задачи и доказательства</h2>
              {selected.tasks.length === 0 ? (
                <EmptyState>{data.emptyTasks}</EmptyState>
              ) : (
                selected.tasks.map((task) => (
                  <div className="task" key={task.id}>
                    <b>
                      {task.key} · {task.title}
                    </b>
                    <small>
                      {task.plannedOn}
                      {task.result ? ` · ${task.result}` : " · результата пока нет"}
                    </small>
                  </div>
                ))
              )}
            </>
          ) : (
            <EmptyState>{data.emptySkills}</EmptyState>
          )}
        </div>
      </div>
      {editing && selected ? (
        <dialog open aria-labelledby="skill-editor-title">
          <div className="between">
            <h2 id="skill-editor-title">{selected.name}</h2>
            <button
              type="button"
              className="square"
              aria-label="Закрыть"
              onClick={() => setEditing(false)}
            >
              <Icon name="close" />
            </button>
          </div>
          <form className="stack" onSubmit={saveSkill}>
            <label>
              Старт
              <select
                value={startScore}
                onChange={(event) => setStartScore(event.target.value)}
              >
                {SCORES.map((score) => (
                  <option key={score} value={score}>
                    {score} · {SKILL_SCORE_LABELS[score]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Цель
              <select
                value={targetScore}
                onChange={(event) => setTargetScore(event.target.value)}
              >
                {SCORES.map((score) => (
                  <option key={score} value={score}>
                    {score} · {SKILL_SCORE_LABELS[score]}
                  </option>
                ))}
              </select>
            </label>
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
            <div className="row dialog-actions">
              <button type="button" className="secondary" onClick={() => setEditing(false)}>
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
