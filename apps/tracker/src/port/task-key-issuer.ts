import type { TaskKey } from "../domain/task";

/** Outbound port: next stable task key. Adapter issues it atomically in a transaction. */
export interface TaskKeyIssuer {
  issueNext(): Promise<TaskKey>;
}
