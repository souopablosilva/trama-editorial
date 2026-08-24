export const O_CAFE_PUBLICATION = {
  name: "O café que te dei",
  slug: "o-cafe-que-te-dei",
  description: "Um caderno brasileiro sobre cafés, lugares e pessoas que valem ser compartilhados.",
  logoUrl: null,
  coverImageUrl: null,
  theme: JSON.stringify({
    home: "ocafe-notebook",
    design: "caderno-de-campo-brasileiro",
    accent: "#B8472E",
    background: "#F7F2E8",
    foreground: "#2E241D",
    secondary: "#29382D",
  }),
} as const;

export const O_CAFE_NAVIGATION = [
  { key: "guides", label: "Cafeterias", href: "/cafeterias", targetType: "route" as const, status: "published" as const, sortOrder: 10 },
  { key: "workflows", label: "Cafés", href: "/cafes", targetType: "route" as const, status: "published" as const, sortOrder: 20 },
  { key: "paths", label: "Da terra", href: "/trilhas", targetType: "route" as const, status: "published" as const, sortOrder: 30 },
  { key: "news", label: "Caderno", href: "/caderno", targetType: "route" as const, status: "published" as const, sortOrder: 40 },
  { key: "pro", label: "Como eu anoto", href: "/como-eu-anoto", targetType: "route" as const, status: "published" as const, sortOrder: 50 },
  { key: "teams", label: "Bilhete com café", href: "/bilhete", targetType: "route" as const, status: "published" as const, sortOrder: 60 },
] as const;

type PublicationRecord = { id: number; ownerUserId: number | null };

export type OCafeBootstrapStore = {
  findBySlug: (slug: string) => Promise<PublicationRecord | undefined>;
  create: (ownerUserId: number) => Promise<PublicationRecord>;
  claimOwnership: (publicationId: number, ownerUserId: number) => Promise<void>;
  ensureOwnerMembership: (publicationId: number, ownerUserId: number) => Promise<void>;
  ensureNavigation: (publicationId: number) => Promise<void>;
};

/**
 * Ensures the managed publication exists without overwriting an existing owner.
 * It is intentionally safe to call on every boot and owner-session synchronization.
 */
export async function ensureOCafePublication(store: OCafeBootstrapStore, ownerUserId: number) {
  let publication = await store.findBySlug(O_CAFE_PUBLICATION.slug);

  if (publication?.ownerUserId && publication.ownerUserId !== ownerUserId) {
    throw new Error(`A publicação ${O_CAFE_PUBLICATION.slug} já pertence a outra conta.`);
  }

  if (!publication) publication = await store.create(ownerUserId);
  if (!publication.ownerUserId) await store.claimOwnership(publication.id, ownerUserId);

  await store.ensureOwnerMembership(publication.id, ownerUserId);
  await store.ensureNavigation(publication.id);
  return publication;
}
