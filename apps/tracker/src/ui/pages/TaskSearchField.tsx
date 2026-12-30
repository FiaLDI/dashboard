"use client";

import { useEffect, useRef } from "react";

export function TaskSearchField({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (window.location.hash === "#search") {
      inputRef.current?.focus();
    }
  }, []);

  return (
    <input
      ref={inputRef}
      id="task-search"
      className="grow"
      type="search"
      placeholder={placeholder}
      aria-label="Поиск задач"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
