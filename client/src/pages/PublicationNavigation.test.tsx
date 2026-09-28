import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  save: vi.fn(),
  invalidate: vi.fn(),
  publication: { data: { id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei" }, isLoading: false },
  navigation: { data: [{ key: "guides", label: "Guias", status: "published", sortOrder: 10 }], isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    auth: { me: { useQuery: () => ({ data: { name: "Pablo Silva", email: "pablo@trama.test" }, isLoading: false }) }, logout: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) } },
    useUtils: () => ({ publications: { adminNavigation: { invalidate: mocks.invalidate }, navigation: { invalidate: mocks.invalidate } }, auth: { me: { setData: vi.fn(), invalidate: vi.fn() } } }),
    publications: {
      getBySlug: { useQuery: () => mocks.publication },
      adminNavigation: { useQuery: (input: unknown) => { mocks.query(input); return mocks.navigation; } },
      updateNavigation: { useMutation: () => ({ mutate: mocks.save, isPending: false }) },
    },
  },
}));

import PublicationNavigation from "./PublicationNavigation";

describe("PublicationNavigation", () => {
  beforeEach(() => { vi.clearAllMocks(); window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/navigation"); });

  it("resolve o slug da rota contextual e retorna ao workspace sem fallback legado", () => {
    render(<PublicationNavigation />);

    expect(mocks.query).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei" });
    fireEvent.click(screen.getAllByRole("button", { name: "Visão geral" }).at(-1)!);
    expect(window.location.pathname).toBe("/account/o-cafe-que-te-dei/admin");
  });
});
