export const ICON_PATHS = {
  home: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  road: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16",
  cal: "M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4 M8 14h1 M14 14h1 M8 17h1",
  task: "M4 13v7h16V8 M4 8V4h11 M8 11l4 4L22 4",
  skills: "M12 2l10 5-10 5L2 7z M2 12l10 5 10-5 M2 17l10 5 10-5",
  test: "M2 9l10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M22 9v8",
  stats: "M4 20V10 M10 20V4 M16 20v-7 M22 20V7",
  pr: "M6 8a2.5 2.5 0 1 1 .01 0M6 21a2.5 2.5 0 1 1 .01 0M18 21a2.5 2.5 0 1 1 .01 0M6 8v8 M18 16V9q0-4-4-4h-2m3-3-3 3 3 3",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6",
  plus: "M12 5v14M5 12h14",
  right: "M9 6l6 6-6 6",
  left: "M15 6l-6 6 6 6",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  close: "M5 5l14 14M5 19 19 5",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  ok: "M5 12l5 5L20 7",
  menu: "M3 6h18M3 12h18M3 18h18",
  db: "M3 6a9 3.5 0 1 1 18 0 9 3.5 0 1 1-18 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0",
  net: "M9 2h6v6H9z M3 16h6v6H3z M15 16h6v6h-6z M12 8v4M6 16v-4h12v4",
  box: "M12 2l10 5v10l-10 5-10-5V7z M2 7l10 5 10-5M12 12v10M7 5l10 5",
  queue: "M3 5h13M3 12h9M3 19h13M16 9l4 3-4 3",
  book: "M5 20V4h15v16H5M9 4v16",
  pulse: "M2 12h5l4-9 4 18 3-9h4",
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="i"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
