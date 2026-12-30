export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends Error {
  readonly entity: string;

  constructor(entity: string, message: string) {
    super(message);
    this.name = "NotFoundError";
    this.entity = entity;
  }
}

export class UniqueConflictError extends Error {
  readonly entity: string;

  constructor(entity: string, message: string) {
    super(message);
    this.name = "UniqueConflictError";
    this.entity = entity;
  }
}

export class CheckConstraintError extends Error {
  readonly entity: string;

  constructor(entity: string, message: string) {
    super(message);
    this.name = "CheckConstraintError";
    this.entity = entity;
  }
}

export type PullRequestConflictDetails = {
  pullRequestId: string;
  existingTaskId: string;
  existingTaskKey: string;
  existingTaskTitle: string;
  owner: string;
  repo: string;
  number: number;
};

export class PullRequestConflictError extends Error {
  readonly conflict: PullRequestConflictDetails;

  constructor(conflict: PullRequestConflictDetails) {
    super(
      `Pull request ${conflict.owner}/${conflict.repo}#${conflict.number} уже связан с задачей ${conflict.existingTaskKey} «${conflict.existingTaskTitle}»`,
    );
    this.name = "PullRequestConflictError";
    this.conflict = conflict;
  }
}

export class GitHubAccessError extends Error {
  constructor(message = "Нет доступа к GitHub. Проверьте токен и права.") {
    super(message);
    this.name = "GitHubAccessError";
  }
}

export class GitHubRateLimitError extends Error {
  constructor(
    message = "GitHub ограничил число запросов. Повторите синхронизацию позже.",
  ) {
    super(message);
    this.name = "GitHubRateLimitError";
  }
}

export class GitHubUnavailableError extends Error {
  constructor(
    message = "GitHub недоступен. Проверьте сеть и повторите синхронизацию.",
  ) {
    super(message);
    this.name = "GitHubUnavailableError";
  }
}

export class GitHubNotConfiguredError extends Error {
  constructor(
    message = "Токен GitHub не задан. Доступен ручной режим привязки.",
  ) {
    super(message);
    this.name = "GitHubNotConfiguredError";
  }
}
