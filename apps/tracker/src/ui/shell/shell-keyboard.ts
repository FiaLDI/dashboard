const TYPING_SELECTOR = "input, textarea, select, [contenteditable='true']";

type TypingCandidate = {
  isContentEditable?: boolean;
  tagName?: string;
  closest?: (selector: string) => unknown;
};

export function isTypingTarget(target: EventTarget | null): boolean {
  if (target === null || typeof target !== "object") {
    return false;
  }
  const candidate = target as TypingCandidate;
  if (candidate.isContentEditable) {
    return true;
  }
  if (typeof candidate.closest === "function") {
    return candidate.closest(TYPING_SELECTOR) !== null;
  }
  const tag = candidate.tagName?.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select";
}

export function shouldCloseOverlayOnEscape(
  event: Pick<KeyboardEvent, "key">,
  overlayOpen: boolean,
): boolean {
  return overlayOpen && event.key === "Escape";
}

export function shouldHandleSearchHotkey(event: KeyboardEvent): boolean {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) {
    return false;
  }
  return !isTypingTarget(event.target);
}

export function focusableElements(root: HTMLElement): HTMLElement[] {
  const nodes = root.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  );
  return [...nodes].filter((node) => !node.hasAttribute("disabled") && node.tabIndex !== -1);
}

export function nextTrappedFocus(
  root: HTMLElement,
  current: EventTarget | null,
  shiftKey: boolean,
): HTMLElement | null {
  const items = focusableElements(root);
  if (items.length === 0) {
    return null;
  }
  const first = items[0];
  const last = items[items.length - 1];
  if (first === undefined || last === undefined) {
    return null;
  }
  const index =
    current !== null && typeof current === "object"
      ? items.indexOf(current as HTMLElement)
      : -1;
  if (shiftKey) {
    if (index <= 0) {
      return last;
    }
    return items[index - 1] ?? last;
  }
  if (index === -1 || index === items.length - 1) {
    return first;
  }
  return items[index + 1] ?? first;
}
