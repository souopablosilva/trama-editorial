import { type ReactNode, useMemo } from "react";
import { Router, useLocation } from "wouter";

export function publicationRouteKey(accountSlug: string, publicationSlug: string) {
  return `${accountSlug}--${publicationSlug}`;
}

function legacyPathFor(pathname: string, accountSlug: string, publicationSlug: string) {
  const canonicalBase = `/${accountSlug}/${publicationSlug}`;
  if (!pathname.startsWith(canonicalBase)) return pathname;
  const routeKey = publicationRouteKey(accountSlug, publicationSlug);
  return `/p/${routeKey}${pathname.slice(canonicalBase.length)}` || `/p/${routeKey}`;
}

function canonicalPathFor(pathname: string, accountSlug: string, publicationSlug: string) {
  const routeKey = publicationRouteKey(accountSlug, publicationSlug);
  const legacyBase = `/p/${routeKey}`;
  if (!pathname.startsWith(legacyBase)) return pathname;
  return `/${accountSlug}/${publicationSlug}${pathname.slice(legacyBase.length)}` || `/${accountSlug}/${publicationSlug}`;
}

/** Serves public publication modules under `/:account/:blog/...` while keeping their scoped tRPC contracts unchanged. */
export function CanonicalPublicRouteBridge({ accountSlug, publicationSlug, children }: { accountSlug: string; publicationSlug: string; children: ReactNode }) {
  const [pathname, navigate] = useLocation();
  const hook = useMemo(() => () => [legacyPathFor(pathname, accountSlug, publicationSlug), (next: string, options?: Parameters<typeof navigate>[1]) => navigate(canonicalPathFor(next, accountSlug, publicationSlug), options)] as [string, (path: string, ...args: any[]) => any], [accountSlug, navigate, pathname, publicationSlug]);
  return <Router hook={hook}>{children}</Router>;
}
