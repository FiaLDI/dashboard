"use client";

import { useState, type FormEvent } from "react";
import {
  submitLinkPullRequest,
  submitMovePullRequest,
} from "@/controller/pull-request-actions";
import type { PullRequestConflictPayload } from "../../controller/result";
import { keepFormOnSaveError } from "./task-form-state";

export type PullRequestLinkFields = {
  numberOrUrl: string;
  owner: string;
  repo: string;
  title: string;
};

export function emptyPullRequestLinkForm(
  owner = "",
  repo = "",
): PullRequestLinkFields {
  return {
    numberOrUrl: "",
    owner,
    repo,
    title: "",
  };
}

export function PullRequestLinkForm({
  taskId,
  defaultOwner,
  defaultRepo,
  onLinked,
}: {
  taskId: string;
  defaultOwner: string;
  defaultRepo: string;
  onLinked: () => void;
}) {
  const [form, setForm] = useState<PullRequestLinkFields>(() =>
    emptyPullRequestLinkForm(defaultOwner, defaultRepo),
  );
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<PullRequestConflictPayload | null>(
    null,
  );
  const [pending, setPending] = useState(false);

  function patch<K extends keyof PullRequestLinkFields>(
    key: K,
    value: PullRequestLinkFields[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const data = new FormData();
    data.set("taskId", taskId);
    data.set("numberOrUrl", form.numberOrUrl);
    data.set("owner", form.owner);
    data.set("repo", form.repo);
    data.set("title", form.title);
    const result = await submitLinkPullRequest(data);
    const next = keepFormOnSaveError(form, result);
    setForm(next.form);
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      setConflict(result.conflict ?? null);
      return;
    }
    setError(null);
    setConflict(null);
    setForm(emptyPullRequestLinkForm(form.owner, form.repo));
    onLinked();
  }

  async function transfer() {
    if (!conflict) {
      return;
    }
    setPending(true);
    const data = new FormData();
    data.set("id", conflict.pullRequestId);
    data.set("taskId", taskId);
    const result = await submitMovePullRequest(data);
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    setConflict(null);
    setForm(emptyPullRequestLinkForm(form.owner, form.repo));
    onLinked();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <label>
        Номер или URL
        <input
          name="numberOrUrl"
          required
          placeholder="#24 или https://github.com/owner/repo/pull/24"
          value={form.numberOrUrl}
          onChange={(event) => patch("numberOrUrl", event.target.value)}
        />
      </label>
      <div className="split">
        <label>
          Owner
          <input
            name="owner"
            placeholder="owner"
            value={form.owner}
            onChange={(event) => patch("owner", event.target.value)}
          />
        </label>
        <label>
          Repo
          <input
            name="repo"
            placeholder="repo"
            value={form.repo}
            onChange={(event) => patch("repo", event.target.value)}
          />
        </label>
      </div>
      <label>
        Название · необязательно
        <input
          name="title"
          value={form.title}
          onChange={(event) => patch("title", event.target.value)}
        />
      </label>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {conflict ? (
        <div className="conflict" role="alert">
          <p>
            {`Этот pull request уже связан с задачей ${conflict.existingTaskKey} «${conflict.existingTaskTitle}». Перенос выполняется только явно.`}
          </p>
          <button
            type="button"
            className="primary"
            disabled={pending}
            onClick={() => {
              void transfer();
            }}
          >
            Перенести на эту задачу
          </button>
        </div>
      ) : null}
      <button type="submit" className="primary" disabled={pending}>
        Привязать
      </button>
    </form>
  );
}
