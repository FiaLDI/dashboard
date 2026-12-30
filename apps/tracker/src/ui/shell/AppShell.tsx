"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ShellContext } from "../../application/usecase/screen-models";
import { isNavActive, NAV_GROUPS, NAV_ITEMS, navItemByPath } from "../nav";
import { BrandMark } from "../svg/BrandMark";
import { Icon } from "../svg/Icon";
import {
  nextTrappedFocus,
  shouldCloseOverlayOnEscape,
  shouldHandleSearchHotkey,
} from "./shell-keyboard";

export function AppShell({
  shell,
  children,
}: {
  shell: ShellContext;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const current = navItemByPath(pathname);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const navId = useId();

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setMenuPath(null);
    if (restoreFocus) {
      queueMicrotask(() => menuButtonRef.current?.focus());
    }
  }, []);

  const openSearch = useCallback(() => {
    closeMenu(false);
    if (pathname === "/tasks") {
      document.getElementById("task-search")?.focus();
      return;
    }
    router.push("/tasks#search");
  }, [closeMenu, pathname, router]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (shouldCloseOverlayOnEscape(event, menuOpen)) {
        event.preventDefault();
        closeMenu(true);
        return;
      }
      if (shouldHandleSearchHotkey(event)) {
        if (document.querySelector("dialog[open]")) {
          return;
        }
        event.preventDefault();
        openSearch();
        return;
      }
      if (event.key === "Tab" && menuOpen && asideRef.current) {
        const next = nextTrappedFocus(
          asideRef.current,
          document.activeElement,
          event.shiftKey,
        );
        if (next) {
          event.preventDefault();
          next.focus();
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [closeMenu, menuOpen, openSearch]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const firstLink = asideRef.current?.querySelector<HTMLElement>("a, button");
    firstLink?.focus();
  }, [menuOpen]);

  return (
    <>
      <a className="skip" href="#content">
        К содержимому
      </a>
      {menuOpen ? (
        <button
          type="button"
          className="nav-backdrop"
          aria-label="Закрыть меню"
          onClick={() => closeMenu(true)}
        />
      ) : null}
      <aside
        ref={asideRef}
        id={navId}
        className={menuOpen ? "open" : undefined}
        aria-label="Основная навигация"
      >
        <div className="row brand">
          <BrandMark />
          Ascent
        </div>
        <nav aria-label="Разделы трекера">
          {NAV_ITEMS.map((item, index) => {
            const group = NAV_GROUPS[index];
            return (
              <div key={item.href}>
                {group ? <span className="nav-group">{group}</span> : null}
                <Link
                  href={item.href}
                  prefetch={false}
                  className={isNavActive(pathname, item.href) ? "active" : undefined}
                  aria-current={isNavActive(pathname, item.href) ? "page" : undefined}
                  onClick={() => closeMenu(false)}
                >
                  <Icon name={item.icon} />
                  {item.label}
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="grow" />
        <div className="profile row">
          <div className="avatar" aria-hidden="true">
            {shell.profileInitials}
          </div>
          <div>
            <b>{shell.profileName}</b>
            <br />
            <small>{shell.profileRole}</small>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <div className="mobile">
            <button
              ref={menuButtonRef}
              type="button"
              className="square"
              aria-label="Меню"
              aria-expanded={menuOpen}
              aria-controls={navId}
              onClick={() => setMenuPath(pathname)}
            >
              <Icon name="menu" />
            </button>
          </div>
          <small className="desktop">Личный трекер</small>
          <span className="desktop muted">/</span>
          <b className="grow">{current.label}</b>
          <button
            type="button"
            className="search"
            onClick={openSearch}
            aria-label="Найти задачу"
          >
            <Icon name="search" />
            <span className="desktop">Найти задачу</span>
            <kbd>/</kbd>
          </button>
          {shell.demoPresent ? (
            <button
              type="button"
              className="link"
              title="Вернуться к демонстрационной дате"
              onClick={() => router.push(`/?date=${shell.demoDate}`)}
            >
              Демо · 10 мар
            </button>
          ) : null}
        </header>
        <section id="content">{children}</section>
      </main>
    </>
  );
}
