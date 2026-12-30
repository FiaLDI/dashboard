"use server";

import { revalidatePath } from "next/cache";
import { linkPullRequest } from "../application/usecase/link-pull-request";
import { movePullRequest } from "../application/usecase/move-pull-request";
import {
  syncPullRequests,
  type SyncPullRequestsResult,
} from "../application/usecase/sync-pull-requests";
import { unlinkPullRequest } from "../application/usecase/unlink-pull-request";
import { trackerPorts } from "../composition/tracker";
import {
  GitHubAccessError,
  GitHubNotConfiguredError,
  GitHubRateLimitError,
  GitHubUnavailableError,
  PullRequestConflictError,
} from "../domain/errors";
import { readOptionalString, readString } from "./parse-form";
import type { ControllerResult } from "./result";

function fail(error: unknown, fallback: string): ControllerResult<never> {
  if (error instanceof PullRequestConflictError) {
    return {
      ok: false,
      message: error.message,
      conflict: error.conflict,
    };
  }
  if (
    error instanceof GitHubAccessError ||
    error instanceof GitHubRateLimitError ||
    error instanceof GitHubUnavailableError ||
    error instanceof GitHubNotConfiguredError
  ) {
    return { ok: false, message: error.message };
  }
  const message =
    error instanceof Error && error.message.trim() !== ""
      ? error.message
      : fallback;
  return { ok: false, message };
}

function refreshPullRequests() {
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/tasks");
  revalidatePath("/pull-requests");
}

export async function submitLinkPullRequest(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const pullRequest = await linkPullRequest(trackerPorts(), {
      taskId: readString(form, "taskId"),
      numberOrUrl: readString(form, "numberOrUrl"),
      owner: readOptionalString(form, "owner"),
      repo: readOptionalString(form, "repo"),
      title: readOptionalString(form, "title"),
    });
    refreshPullRequests();
    return { ok: true, data: { id: pullRequest.id } };
  } catch (error) {
    return fail(error, "Не удалось привязать pull request");
  }
}

export async function submitUnlinkPullRequest(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const id = readString(form, "id");
    await unlinkPullRequest(trackerPorts(), id);
    refreshPullRequests();
    return { ok: true, data: { id } };
  } catch (error) {
    return fail(error, "Не удалось отвязать pull request");
  }
}

export async function submitMovePullRequest(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const pullRequest = await movePullRequest(trackerPorts(), {
      id: readString(form, "id"),
      taskId: readString(form, "taskId"),
    });
    refreshPullRequests();
    return { ok: true, data: { id: pullRequest.id } };
  } catch (error) {
    return fail(error, "Не удалось перенести pull request");
  }
}

export async function submitSyncPullRequests(): Promise<
  ControllerResult<SyncPullRequestsResult>
> {
  try {
    const result = await syncPullRequests(trackerPorts());
    refreshPullRequests();
    return { ok: true, data: result };
  } catch (error) {
    return fail(error, "Не удалось синхронизировать pull requests");
  }
}

export async function submitResolveGitHubConflict(
  form: FormData,
): Promise<ControllerResult<{ id: string }>> {
  try {
    const pullRequest = await linkPullRequest(trackerPorts(), {
      taskId: readString(form, "taskId"),
      numberOrUrl: readString(form, "numberOrUrl"),
      owner: readOptionalString(form, "owner"),
      repo: readOptionalString(form, "repo"),
      title: readOptionalString(form, "title"),
    });
    refreshPullRequests();
    return { ok: true, data: { id: pullRequest.id } };
  } catch (error) {
    return fail(error, "Не удалось привязать pull request вручную");
  }
}
