import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/PublicationHomeRegistry", () => ({ resolvePublicationHome: () => undefined }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: () => ({ data: { id: 30001, slug: "o-cafe-que-te-dei", name: "O café que te dei", description: "Caderno de campo.", theme: null }, isLoading: false }) },
      content: { useQuery: () => ({ data: [], isLoading: false }) },
      navigation: { useQuery: () => ({ data: [], isLoading: false }) },
    },
  },
}));

import PublicationPublic from "./PublicationPublic";

describe("PublicationPublic", () => {
  beforeEach(() => window.history.pushState({}, "", "/p/o-cafe-que-te-dei"));

  it("abre a administração pela rota contextual direta da publicação", () => {
    render(<PublicationPublic />);

    fireEvent.click(screen.getByRole("button", { name: "Administração" }));
    expect(window.location.pathname).toBe("/p/o-cafe-que-te-dei/admin");
  });
});
