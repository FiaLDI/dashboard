export type ControllerOk<T> = {
  ok: true;
  data: T;
};

export type PullRequestConflictPayload = {
  pullRequestId: string;
  existingTaskId: string;
  existingTaskKey: string;
  existingTaskTitle: string;
  owner: string;
  repo: string;
  number: number;
};

export type ControllerErr = {
  ok: false;
  message: string;
  conflict?: PullRequestConflictPayload;
};

export type ControllerResult<T> = ControllerOk<T> | ControllerErr;

export async function runController<T>(
  load: () => Promise<T>,
  fallbackMessage: string,
): Promise<ControllerResult<T>> {
  try {
    return { ok: true, data: await load() };
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim() !== ""
        ? error.message
        : fallbackMessage;
    return { ok: false, message };
  }
}
