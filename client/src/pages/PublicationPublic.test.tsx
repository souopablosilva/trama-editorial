import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getBySlugQuery } = vi.hoisted(() => ({
  getBySlugQuery: vi.fn(() => ({ data: { id: 30001, slug: "o-cafe-que-te-dei", name: "O café que te dei", description: "Caderno de campo.", theme: null }, isLoading: false })),
}));

vi.mock("@/components/PublicationHomeRegistry", () => ({ resolvePublicationHome: () => undefined }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: getBySlugQuery },
      content: { useQuery: () => ({ data: [], isLoading: false }) },
      navigation: { useQuery: () => ({ data: [], isLoading: false }) },
    },
    themes: { activeFor: { useQuery: () => ({ data: null, isLoading: false }) } },
  },
}));

import PublicationPublic from "./PublicationPublic";

describe("PublicationPublic", () => {
  beforeEach(() => { window.history.pushState({}, "", "/account/o-cafe-que-te-dei"); getBySlugQuery.mockClear(); });

  it("abre a administração pela rota contextual direta da publicação", () => {
    render(<PublicationPublic />);

    fireEvent.click(screen.getByRole("button", { name: "Administração" }));
    expect(window.location.pathname).toBe("/account/o-cafe-que-te-dei/admin");
  });

  it("mantém conta e publicação na rota e na consulta contextual", () => {
    render(<PublicationPublic accountSlug="estudio-dois" publicationSlug="revista" />);

    expect(getBySlugQuery).toHaveBeenCalledWith({ slug: "estudio-dois--revista" }, expect.objectContaining({ enabled: true }));
    fireEvent.click(screen.getByRole("button", { name: "Administração" }));
    expect(window.location.pathname).toBe("/estudio-dois/revista/admin");
  });
});
