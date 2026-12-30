import {
  githubPullRequestUrl,
  pullRequestStateLabel,
} from "../../domain/pull-request";
import { DEFAULT_PLAN } from "../../domain/plan";
import { formatPeriodLabel } from "./load-board";
import { findPlan } from "./screen-read";
import type { PullRequestsScreen } from "./screen-models";
import type { TrackerPorts } from "./tracker-ports";

export async function getPullRequestsScreen(
  ports: TrackerPorts,
): Promise<PullRequestsScreen> {
  const plan = await findPlan(ports);
  const github = ports.github.status();
  const [tasks, stored] = await Promise.all([
    ports.tasks.listSummaries(),
    ports.pullRequests.list(),
  ]);
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const pullRequests = stored
    .flatMap((pullRequest) => {
      const task = taskById.get(pullRequest.taskId);
      if (!task) {
        return [];
      }
      return [
        {
          id: pullRequest.id,
          owner: pullRequest.owner,
          repo: pullRequest.repo,
          number: pullRequest.number,
          title: pullRequest.title,
          url:
            pullRequest.url ??
            githubPullRequestUrl(
              pullRequest.owner,
              pullRequest.repo,
              pullRequest.number,
            ),
          stateLabel: pullRequestStateLabel(pullRequest),
          taskId: task.id,
          taskKey: task.key,
          taskTitle: task.title,
        },
      ];
    })
    .sort((left, right) => {
      if (left.number !== right.number) {
        return left.number - right.number;
      }
      return `${left.owner}/${left.repo}`.localeCompare(
        `${right.owner}/${right.repo}`,
      );
    });

  return {
    status: pullRequests.length === 0 ? "empty" : "ready",
    title: "Pull requests",
    subtitle: formatPeriodLabel(
      plan?.startsOn ?? DEFAULT_PLAN.startsOn,
      plan?.endsOn ?? DEFAULT_PLAN.endsOn,
    ),
    empty: "Связанных pull requests пока нет",
    note:
      github.mode === "ready"
        ? "Синхронизация обновляет реестр по кнопке. Ручная привязка важнее автоматической. Merge не закрывает задачу. Отвязка снимает связь в трекере и не удаляет pull request на GitHub."
        : "Номера указаны вручную. Отвязка снимает связь в трекере и не удаляет pull request на GitHub.",
    pullRequests,
    tasks: tasks.map((task) => ({
      id: task.id,
      key: task.key,
      title: task.title,
    })),
    defaultOwner: github.owner ?? pullRequests[0]?.owner ?? "",
    defaultRepo: github.repo ?? pullRequests[0]?.repo ?? "",
    github: {
      mode: github.mode,
      message: github.message,
      canSync: github.mode === "ready",
    },
  };
}
