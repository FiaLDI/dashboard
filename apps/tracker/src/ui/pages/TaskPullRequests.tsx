"use client";

import { useState } from "react";
import { submitUnlinkPullRequest } from "@/controller/pull-request-actions";
import type { ListedPullRequest } from "../../application/usecase/list-tasks";
import { githubPullRequestUrl } from "../../domain/pull-request";
import { Icon } from "../svg/Icon";
import { ConfirmDialog } from "./ConfirmDialog";
import { PullRequestLinkForm } from "./PullRequestLinkForm";

function pullRequestHref(pullRequest: ListedPullRequest): string {
  return (
    pullRequest.url ??
    githubPullRequestUrl(pullRequest.owner, pullRequest.repo, pullRequest.number)
  );
}

export function TaskPullRequests({
  taskId,
  pullRequests,
  onChanged,
}: {
  taskId: string;
  pullRequests: ListedPullRequest[];
  onChanged: () => void;
}) {
  const [unlinkId, setUnlinkId] = useState<string | null>(null);
  const [unlinkError, setUnlinkError] = useState<string | null>(null);
  const [unlinkPending, setUnlinkPending] = useState(false);
  const unlinking =
    pullRequests.find((item) => item.id === unlinkId) ?? null;
  const last = pullRequests[pullRequests.length - 1];

  return (
    <div>
      <b>Pull requests</b>
      {pullRequests.length === 0 ? (
        <p className="note">Связанных pull requests пока нет. Закрыть задачу можно без PR.</p>
      ) : (
        pullRequests.map((pullRequest) => (
          <div key={pullRequest.id} className="task-pr-row">
            <small>
              <a
                className="pr"
                href={pullRequestHref(pullRequest)}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="pr" />#{pullRequest.number}
              </a>{" "}
              {pullRequest.owner}/{pullRequest.repo}
              {pullRequest.title ? ` · ${pullRequest.title}` : ""}
            </small>
            <button
              type="button"
              className="link"
              onClick={() => setUnlinkId(pullRequest.id)}
            >
              Отвязать
            </button>
          </div>
        ))
      )}
      <PullRequestLinkForm
        taskId={taskId}
        defaultOwner={last?.owner ?? ""}
        defaultRepo={last?.repo ?? ""}
        onLinked={onChanged}
      />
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
          const data = new FormData();
          data.set("id", unlinking.id);
          void submitUnlinkPullRequest(data).then((result) => {
            setUnlinkPending(false);
            if (!result.ok) {
              setUnlinkError(result.message);
              return;
            }
            setUnlinkId(null);
            onChanged();
          });
        }}
      />
    </div>
  );
}
