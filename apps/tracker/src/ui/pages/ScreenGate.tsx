import type { ReactNode } from "react";
import type { ControllerResult } from "../../controller/result";
import { ErrorState } from "../states/ScreenStates";

export function ScreenGate<T>({
  result,
  children,
}: {
  result: ControllerResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (!result.ok) {
    return <ErrorState message={result.message} />;
  }
  return children(result.data);
}
