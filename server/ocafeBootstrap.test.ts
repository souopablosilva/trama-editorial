import { describe, expect, it } from "vitest";
import { ensureOCafePublication, O_CAFE_NAVIGATION, O_CAFE_PUBLICATION, type OCafeBootstrapStore } from "./ocafeBootstrap";

function createMemoryStore(): { store: OCafeBootstrapStore; state: { publication: { id: number; ownerUserId: number | null } | undefined; members: Set<string>; navigation: Set<string>; creates: number } } {
  const state = { publication: undefined as { id: number; ownerUserId: number | null } | undefined, members: new Set<string>(), navigation: new Set<string>(), creates: 0 };
  return {
    state,
    store: {
      findBySlug: async () => state.publication,
      create: async (ownerUserId) => {
        state.creates += 1;
        state.publication = { id: 91, ownerUserId };
        return state.publication;
      },
      claimOwnership: async (publicationId, ownerUserId) => {
        if (state.publication?.id === publicationId) state.publication.ownerUserId = ownerUserId;
      },
      ensureOwnerMembership: async (publicationId, ownerUserId) => {
        state.members.add(`${publicationId}:${ownerUserId}:owner`);
      },
      ensureNavigation: async () => {
        O_CAFE_NAVIGATION.forEach((item) => state.navigation.add(item.key));
      },
    },
  };
}

describe("managed coffee publication bootstrap", () => {
  it("creates O café que te dei once and safely reuses it on later runs", async () => {
    const { store, state } = createMemoryStore();

    await ensureOCafePublication(store, 7);
    await ensureOCafePublication(store, 7);

    expect(state.creates).toBe(1);
    expect(state.publication).toEqual({ id: 91, ownerUserId: 7 });
    expect(state.members).toEqual(new Set(["91:7:owner"]));
    expect(state.navigation.size).toBe(O_CAFE_NAVIGATION.length);
  });

  it("does not take over a publication owned by another account", async () => {
    const { store, state } = createMemoryStore();
    state.publication = { id: 22, ownerUserId: 99 };

    await expect(ensureOCafePublication(store, 7)).rejects.toThrow(`A publicação ${O_CAFE_PUBLICATION.slug} já pertence a outra conta.`);
    expect(state.creates).toBe(0);
    expect(state.members.size).toBe(0);
  });
});

