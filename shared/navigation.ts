export const NAVIGATION_ITEM_KEYS = ["guides", "workflows", "news", "pro", "teams"] as const;

export type NavigationItemKey = (typeof NAVIGATION_ITEM_KEYS)[number];

export const DEFAULT_NAVIGATION_ITEMS = [
  { key: "guides", label: "Guias", href: "/guias", targetType: "route" as const, status: "published" as const, sortOrder: 10 },
  { key: "workflows", label: "Workflows", href: "/workflows", targetType: "route" as const, status: "published" as const, sortOrder: 20 },
  { key: "news", label: "News", href: "/news", targetType: "route" as const, status: "published" as const, sortOrder: 30 },
  { key: "pro", label: "Trilhas Pro", href: "/pro", targetType: "route" as const, status: "published" as const, sortOrder: 40 },
  { key: "teams", label: "Para equipes", href: "/equipes", targetType: "route" as const, status: "published" as const, sortOrder: 50 },
] as const;

export type NavigationItem = (typeof DEFAULT_NAVIGATION_ITEMS)[number];
