import { type ReactNode, useMemo } from "react";
import { Router, useLocation } from "wouter";
import { publicationBasePath, publicationRouteKey } from "@/lib/publicationRoutes";

function internalPathFor(pathname: string, accountSlug: string, publicationSlug: string) {
  const publicBase = publicationBasePath(accountSlug, publicationSlug);
  if (!pathname.startsWith(publicBase)) return pathname;
  return `/${accountSlug}/${publicationRouteKey(accountSlug, publicationSlug)}${pathname.slice(publicBase.length)}`;
}

function publicPathFor(pathname: string, accountSlug: string, publicationSlug: string) {
  const internalBase = `/${accountSlug}/${publicationRouteKey(accountSlug, publicationSlug)}`;
  if (!pathname.startsWith(internalBase)) return pathname;
  return `${publicationBasePath(accountSlug, publicationSlug)}${pathname.slice(internalBase.length)}`;
}

/** Keeps the browser on one canonical account/publication URL while descendants receive the contextual query key. */
export function PublicationRouteScope({ accountSlug, publicationSlug, children }: { accountSlug: string; publicationSlug: string; children: ReactNode }) {
  const [pathname, navigate] = useLocation();
  const hook = useMemo(
    () => () => [
      internalPathFor(pathname, accountSlug, publicationSlug),
      (next: string, options?: Parameters<typeof navigate>[1]) => navigate(publicPathFor(next, accountSlug, publicationSlug), options),
    ] as [string, (path: string, ...args: any[]) => any],
    [accountSlug, navigate, pathname, publicationSlug],
  );
  return <Router hook={hook}>{children}</Router>;
}
