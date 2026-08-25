import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ publicationNavigation: vi.fn(), legacyNavigation: vi.fn() }));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: { navigation: { useQuery: mocks.publicationNavigation } },
    navigation: { list: { useQuery: mocks.legacyNavigation } },
  },
}));

import PublicHeader from "./PublicHeader";

describe("PublicHeader", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/tutoriaisdeia/news");
    mocks.publicationNavigation.mockReturnValue({ data: [{ key: "guides", label: "Guias", targetType: "anchor", href: "#guias", status: "published" }], isLoading: false });
    mocks.legacyNavigation.mockReturnValue({ data: [{ key: "coffee", label: "Cafeterias", targetType: "page", href: "/cafe", status: "published" }], isLoading: false });
  });

  it("usa a navegação contextual do Tutoriais de IA no novo prefixo público", () => {
    render(<PublicHeader />);

    expect(mocks.publicationNavigation).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia" }, { enabled: true });
    expect(screen.getByRole("button", { name: "Guias" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cafeterias" })).not.toBeInTheDocument();
  });

  it("leva para a conta da publicação resolvida, sem reutilizar o slug legado", () => {
    render(<PublicHeader publicationSlug="o-cafe-que-te-dei" basePath="/p/o-cafe-que-te-dei" showActions />);
    fireEvent.click(screen.getByRole("button", { name: "Minha conta" }));
    expect(window.location.pathname).toBe("/p/o-cafe-que-te-dei/conta");
  });
});
