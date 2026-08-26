import { type ReactNode, useMemo } from "react";
import { Router, useLocation } from "wouter";

function legacyPathFor(pathname: string, publicationSlug: string) {
  const canonicalBase = `/${publicationSlug}`;
  if (!pathname.startsWith(canonicalBase)) return pathname;
  return `/p/${publicationSlug}${pathname.slice(canonicalBase.length)}` || `/p/${publicationSlug}`;
}

function canonicalPathFor(pathname: string, publicationSlug: string) {
  const legacyBase = `/p/${publicationSlug}`;
  if (!pathname.startsWith(legacyBase)) return pathname;
  return `/${publicationSlug}${pathname.slice(legacyBase.length)}` || `/${publicationSlug}`;
}

/** Serves public publication modules under `/:blog/...` while keeping their scoped tRPC contracts unchanged. */
export function CanonicalPublicRouteBridge({ publicationSlug, children }: { publicationSlug: string; children: ReactNode }) {
  const [pathname, navigate] = useLocation();
  const hook = useMemo(() => () => [legacyPathFor(pathname, publicationSlug), (next: string, options?: Parameters<typeof navigate>[1]) => navigate(canonicalPathFor(next, publicationSlug), options)] as [string, (path: string, ...args: any[]) => any], [navigate, pathname, publicationSlug]);
  return <Router hook={hook}>{children}</Router>;
}
