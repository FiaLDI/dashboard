"use client";

import type { ReactNode } from "react";
import { Icon } from "../svg/Icon";

export function PageChrome({
  title,
  subtitle,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <div className="between title">
        <div>
          <h1>{title}</h1>
          <small>{subtitle}</small>
        </div>
        {actionLabel ? (
          <button
            type="button"
            className="primary"
            disabled={!onAction}
            onClick={onAction}
          >
            <Icon name="plus" />
            {actionLabel}
          </button>
        ) : null}
      </div>
      {children}
    </>
  );
}
