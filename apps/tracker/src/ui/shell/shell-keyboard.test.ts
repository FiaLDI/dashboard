import { describe, expect, it } from "vitest";
import {
  isTypingTarget,
  nextTrappedFocus,
  shouldCloseOverlayOnEscape,
  shouldHandleSearchHotkey,
} from "./shell-keyboard";

function keyEvent(
  key: string,
  target: EventTarget | null,
  extras: Partial<KeyboardEvent> = {},
): KeyboardEvent {
  return {
    key,
    target,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...extras,
  } as KeyboardEvent;
}

describe("клавиатура оболочки", () => {
  it("не перехватывает / внутри поля ввода", () => {
    const input = {
      isContentEditable: false,
      closest: (selector: string) => (selector.includes("input") ? input : null),
    };
    expect(isTypingTarget(input as unknown as EventTarget)).toBe(true);
    expect(
      shouldHandleSearchHotkey(keyEvent("/", input as unknown as EventTarget)),
    ).toBe(false);
  });

  it("закрывает меню по Escape и не трогает закрытое меню", () => {
    expect(shouldCloseOverlayOnEscape({ key: "Escape" }, true)).toBe(true);
    expect(shouldCloseOverlayOnEscape({ key: "Escape" }, false)).toBe(false);
    expect(shouldCloseOverlayOnEscape({ key: "Enter" }, true)).toBe(false);
  });

  it("открывает поиск по / вне полей ввода", () => {
    expect(shouldHandleSearchHotkey(keyEvent("/", null))).toBe(true);
  });

  it("возвращает фокус по кругу внутри меню", () => {
    const first = { tabIndex: 0, hasAttribute: () => false } as unknown as HTMLElement;
    const last = { tabIndex: 0, hasAttribute: () => false } as unknown as HTMLElement;
    const root = {
      querySelectorAll: () => [first, last],
    } as unknown as HTMLElement;

    expect(nextTrappedFocus(root, last, false)).toBe(first);
    expect(nextTrappedFocus(root, first, true)).toBe(last);
  });
});
