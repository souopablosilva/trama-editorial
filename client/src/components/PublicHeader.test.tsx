import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ publicationNavigation: vi.fn() }));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: { navigation: { useQuery: mocks.publicationNavigation } },
  },
}));

import PublicHeader from "./PublicHeader";

describe("PublicHeader", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/trama-inicial/tutoriais-de-ia/news");
    mocks.publicationNavigation.mockReturnValue({ data: [{ key: "guides", label: "Guias", targetType: "anchor", href: "#guides", status: "published" }], isLoading: false });
  });

  it("usa a navegação contextual do Tutoriais de IA no novo prefixo público", () => {
    render(<PublicHeader publicationSlug="tutoriais-de-ia" basePath="/trama-inicial/tutoriais-de-ia" />);

    expect(mocks.publicationNavigation).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia" });
    expect(screen.getByRole("button", { name: "Guias" })).toBeInTheDocument();
  });

  it("leva para a conta da publicação resolvida, sem reutilizar o slug legado", () => {
    render(<PublicHeader publicationSlug="o-cafe-que-te-dei" basePath="/trama-inicial/o-cafe-que-te-dei" showActions />);
    fireEvent.click(screen.getByRole("button", { name: "Minha conta" }));
    expect(window.location.pathname).toBe("/trama-inicial/o-cafe-que-te-dei/account");
  });
});
