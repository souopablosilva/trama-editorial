import { type ReactNode, useMemo } from "react";
import { Router, useLocation } from "wouter";

function legacyPathFor(pathname: string, accountSlug: string, publicationSlug: string) {
  const canonicalBase = `/${accountSlug}/${publicationSlug}`;
  if (!pathname.startsWith(canonicalBase)) return pathname;
  return `/p/${publicationSlug}${pathname.slice(canonicalBase.length)}` || `/p/${publicationSlug}`;
}

function canonicalPathFor(pathname: string, accountSlug: string, publicationSlug: string) {
  const legacyBase = `/p/${publicationSlug}`;
  if (!pathname.startsWith(legacyBase)) return pathname;
  return `/${accountSlug}/${publicationSlug}${pathname.slice(legacyBase.length)}` || `/${accountSlug}/${publicationSlug}`;
}

/**
 * Keeps existing publication-scoped modules isolated while they are served from
 * the canonical `/:account/:publication/...` hierarchy. Descendants continue
 * to resolve their contextual publication slug, and navigations are rewritten
 * back to the canonical hierarchy before reaching the browser.
 */
export function CanonicalPublicationRouteBridge({ accountSlug, publicationSlug, children }: { accountSlug: string; publicationSlug: string; children: ReactNode }) {
  const [pathname, navigate] = useLocation();
  const hook = useMemo(() => () => [legacyPathFor(pathname, accountSlug, publicationSlug), (next: string, options?: Parameters<typeof navigate>[1]) => navigate(canonicalPathFor(next, accountSlug, publicationSlug), options)] as [string, (path: string, ...args: any[]) => any], [accountSlug, navigate, pathname, publicationSlug]);
  return <Router hook={hook}>{children}</Router>;
}
