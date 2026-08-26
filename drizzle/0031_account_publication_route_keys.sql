UPDATE `routeSlugs` AS route_slug
INNER JOIN `publications` AS publication ON publication.id = route_slug.publicationId
INNER JOIN `accounts` AS account ON account.id = publication.accountId
SET route_slug.slug = CONCAT(account.slug, '--', publication.slug)
WHERE route_slug.kind = 'publication' AND route_slug.publicationId IS NOT NULL;
