export const NAV_GROUPS = [
  "Рабочее пространство",
  "",
  "",
  "",
  "Развитие",
  "",
  "",
  "Репозиторий",
] as const;

export const NAV_ITEMS = [
  { href: "/", label: "Обзор", icon: "home" },
  { href: "/plan", label: "План развития", icon: "road" },
  { href: "/calendar", label: "Календарь", icon: "cal" },
  { href: "/tasks", label: "Задачи", icon: "task" },
  { href: "/skills", label: "Компетенции", icon: "skills" },
  { href: "/assessments", label: "Проверки", icon: "test" },
  { href: "/analytics", label: "Аналитика", icon: "stats" },
  { href: "/pull-requests", label: "Pull requests", icon: "pr" },
] as const;

export type NavIcon = (typeof NAV_ITEMS)[number]["icon"];
export type NavHref = (typeof NAV_ITEMS)[number]["href"];

export function navItemByPath(pathname: string) {
  const exact = NAV_ITEMS.find((item) => item.href === pathname);
  if (exact) {
    return exact;
  }
  return NAV_ITEMS[0];
}

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
