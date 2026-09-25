export function publicationRouteKey(accountSlug: string, publicationSlug: string) {
  return `${accountSlug}--${publicationSlug}`;
}

export function publicationBasePath(accountSlug: string, publicationSlug: string) {
  return `/${accountSlug}/${publicationSlug}`;
}

export function publicationAdminPath(accountSlug: string, publicationSlug: string) {
  return `${publicationBasePath(accountSlug, publicationSlug)}/admin`;
}
