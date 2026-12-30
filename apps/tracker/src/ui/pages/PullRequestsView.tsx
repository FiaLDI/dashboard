"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  submitMovePullRequest,
  submitResolveGitHubConflict,
  submitSyncPullRequests,
  submitUnlinkPullRequest,
} from "@/controller/pull-request-actions";
import type { SyncPullRequestConflict } from "../../application/usecase/sync-pull-requests";
import type { PullRequestsScreen } from "../../application/usecase/screen-models";
import { EmptyState } from "../states/ScreenStates";
import { Icon } from "../svg/Icon";
import { ConfirmDialog } from "./ConfirmDialog";
import { PageChrome } from "./PageChrome";
import { PullRequestLinkForm } from "./PullRequestLinkForm";

export function PullRequestsView({ data }: { data: PullRequestsScreen }) {
  const router = useRouter();
  const [taskId, setTaskId] = useState(data.tasks[0]?.id ?? "");
  const [unlinkId, setUnlinkId] = useState<string | null>(null);
  const [unlinkError, setUnlinkError] = useState<string | null>(null);
  const [unlinkPending, setUnlinkPending] = useState(false);
  const [moveId, setMoveId] = useState<string | null>(null);
  const [moveTaskId, setMoveTaskId] = useState("");
  const [moveError, setMoveError] = useState<string | null>(null);
  const [movePending, setMovePending] = useState(false);
  const [syncPending, setSyncPending] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<SyncPullRequestConflict[]>([]);
  const [conflictTaskIds, setConflictTaskIds] = useState<Record<number, string>>(
    {},
  );
  const [conflictPending, setConflictPending] = useState<number | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const unlinking =
    data.pullRequests.find((item) => item.id === unlinkId) ?? null;
  const moving = data.pullRequests.find((item) => item.id === moveId) ?? null;

  function refresh() {
    router.refresh();
  }

  return (
    <PageChrome title={data.title} subtitle={data.subtitle}>
      <div className="card">
          <h2>Синхронизация GitHub</h2>
          <p className="note">{data.github.message}</p>
          <button
            type="button"
            className="primary"
            disabled={!data.github.canSync || syncPending}
            onClick={() => {
              setSyncPending(true);
              setSyncError(null);
              setSyncMessage(null);
              setConflictError(null);
              void submitSyncPullRequests().then((result) => {
                setSyncPending(false);
                if (!result.ok) {
                  setSyncError(result.message);
                  return;
                }
                setSyncMessage(result.data.message);
                setConflicts(result.data.conflicts);
                const nextIds: Record<number, string> = {};
                for (const conflict of result.data.conflicts) {
                  const preferred = data.tasks.find((task) =>
                    [...conflict.titleKeys, ...conflict.branchKeys].includes(
                      task.key,
                    ),
                  );
                  nextIds[conflict.number] =
                    preferred?.id ?? data.tasks[0]?.id ?? "";
                }
                setConflictTaskIds(nextIds);
                refresh();
              });
            }}
          >
            {syncPending ? "Синхронизация…" : "Синхронизировать"}
          </button>
          {syncError ? (
            <p className="form-error" role="alert">
              {syncError}
            </p>
          ) : null}
          {syncMessage ? <p className="note">{syncMessage}</p> : null}
          {conflicts.length > 0 ? (
            <div className="stack space">
              <h3>Нужен ручной выбор</h3>
              <p className="note">
                Ключ в заголовке и в ветке расходятся. Автоматика задачу не
                выбирает.
              </p>
              {conflicts.map((conflict) => (
                <form
                  key={`${conflict.owner}/${conflict.repo}#${conflict.number}`}
                  className="stack"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const chosen = conflictTaskIds[conflict.number] ?? "";
                    if (!chosen) {
                      setConflictError("Выберите задачу");
                      return;
                    }
                    setConflictPending(conflict.number);
                    setConflictError(null);
                    const form = new FormData();
                    form.set("taskId", chosen);
                    form.set("numberOrUrl", String(conflict.number));
                    form.set("owner", conflict.owner);
                    form.set("repo", conflict.repo);
                    form.set("title", conflict.title);
                    void submitResolveGitHubConflict(form).then((result) => {
                      setConflictPending(null);
                      if (!result.ok) {
                        setConflictError(result.message);
                        return;
                      }
                      setConflicts((current) =>
                        current.filter((item) => item.number !== conflict.number),
                      );
                      refresh();
                    });
                  }}
                >
                  <p>
                    {conflict.owner}/{conflict.repo}#{conflict.number}
                    {conflict.title ? ` · ${conflict.title}` : ""}
                    {conflict.headRef ? ` · ${conflict.headRef}` : ""}
                  </p>
                  <p className="note">
                    Заголовок: {conflict.titleKeys.join(", ") || "нет ключа"}.
                    Ветка: {conflict.branchKeys.join(", ") || "нет ключа"}.
                  </p>
                  <label>
                    Задача
                    <select
                      aria-label={`Задача для ${conflict.owner}/${conflict.repo}#${conflict.number}`}
                      value={conflictTaskIds[conflict.number] ?? ""}
                      onChange={(event) =>
                        setConflictTaskIds((current) => ({
                          ...current,
                          [conflict.number]: event.target.value,
                        }))
                      }
                    >
                      {data.tasks.map((task) => (
                        <option key={task.id} value={task.id}>
                          {task.key} · {task.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="submit"
                    className="primary"
                    disabled={conflictPending === conflict.number}
                  >
                    Привязать вручную
                  </button>
                </form>
              ))}
              {conflictError ? (
                <p className="form-error" role="alert">
                  {conflictError}
                </p>
              ) : null}
            </div>
          ) : null}
      </div>
      <div className="grid space">
        <div className="card">
          <h2>Связанные pull requests</h2>
          <p className="note">{data.note}</p>
          {data.pullRequests.length === 0 ? (
            <EmptyState>{data.empty}</EmptyState>
          ) : (
            data.pullRequests.map((pullRequest) => (
              <div key={pullRequest.id} className="pr-entry">
                <a
                  className="pr"
                  href={pullRequest.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Icon name="pr" />#{pullRequest.number}
                </a>
                <div className="pr-entry-body">
                  <div className="pr-entry-head">
                    <b className="pr-entry-title">
                      {pullRequest.owner}/{pullRequest.repo}#{pullRequest.number}
                      {pullRequest.title ? ` · ${pullRequest.title}` : ""}
                    </b>
                    <div className="pr-entry-actions">
                      <button
                        type="button"
                        className="link"
                        onClick={() => {
                          setMoveId(pullRequest.id);
                          setMoveTaskId(
                            data.tasks.find((task) => task.id !== pullRequest.taskId)
                              ?.id ?? pullRequest.taskId,
                          );
                          setMoveError(null);
                        }}
                      >
                        Перенести
                      </button>
                      <button
                        type="button"
                        className="link"
                        onClick={() => setUnlinkId(pullRequest.id)}
                      >
                        Отвязать
                      </button>
                    </div>
                  </div>
                  <small className="pr-entry-meta">
                    {pullRequest.stateLabel}
                    {" · "}
                    <a href={pullRequest.url} target="_blank" rel="noreferrer">
                      {pullRequest.url}
                    </a>
                  </small>
                  <Link className="link pr-entry-task" href={`/tasks?task=${pullRequest.taskKey}`}>
                    {pullRequest.taskKey} · {pullRequest.taskTitle}
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="card">
          <h2>Привязать вручную</h2>
          <p className="note">
            Укажите номер и репозиторий или полный URL. Токен GitHub не нужен.
          </p>
          {data.tasks.length === 0 ? (
            <EmptyState>Сначала создайте задачу</EmptyState>
          ) : (
            <div className="stack">
              <label>
                Задача
                <select
                  aria-label="Задача для привязки"
                  value={taskId}
                  onChange={(event) => setTaskId(event.target.value)}
                >
                  {data.tasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.key} · {task.title}
                    </option>
                  ))}
                </select>
              </label>
              {taskId ? (
                <PullRequestLinkForm
                  key={taskId}
                  taskId={taskId}
                  defaultOwner={data.defaultOwner}
                  defaultRepo={data.defaultRepo}
                  onLinked={refresh}
                />
              ) : null}
            </div>
          )}
        </div>
      </div>
      {moving ? (
        <div className="card space">
          <h2>
            Перенести {moving.owner}/{moving.repo}#{moving.number}
          </h2>
          <p className="note">
            Сейчас связан с {moving.taskKey} «{moving.taskTitle}». Выберите другую
            задачу и подтвердите перенос.
          </p>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              setMovePending(true);
              const form = new FormData();
              form.set("id", moving.id);
              form.set("taskId", moveTaskId);
              void submitMovePullRequest(form).then((result) => {
                setMovePending(false);
                if (!result.ok) {
                  setMoveError(result.message);
                  return;
                }
                setMoveId(null);
                refresh();
              });
            }}
          >
            <label>
              Новая задача
              <select
                aria-label="Задача для переноса"
                value={moveTaskId}
                onChange={(event) => setMoveTaskId(event.target.value)}
              >
                {data.tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.key} · {task.title}
                  </option>
                ))}
              </select>
            </label>
            {moveError ? (
              <p className="form-error" role="alert">
                {moveError}
              </p>
            ) : null}
            <div className="row dialog-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setMoveId(null)}
              >
                Отмена
              </button>
              <button type="submit" className="primary" disabled={movePending}>
                Перенести
              </button>
            </div>
          </form>
        </div>
      ) : null}
      <ConfirmDialog
        open={Boolean(unlinking)}
        title="Отвязать pull request"
        message={
          unlinking
            ? `Отвязать ${unlinking.owner}/${unlinking.repo}#${unlinking.number}? Связь в трекере будет удалена. Pull request на GitHub останется.`
            : ""
        }
        confirmLabel="Отвязать"
        pending={unlinkPending}
        error={unlinkError}
        onClose={() => {
          setUnlinkId(null);
          setUnlinkError(null);
        }}
        onConfirm={() => {
          if (!unlinking) {
            return;
          }
          setUnlinkPending(true);
          const form = new FormData();
          form.set("id", unlinking.id);
          void submitUnlinkPullRequest(form).then((result) => {
            setUnlinkPending(false);
            if (!result.ok) {
              setUnlinkError(result.message);
              return;
            }
            setUnlinkId(null);
            refresh();
          });
        }}
      />
    </PageChrome>
  );
}
