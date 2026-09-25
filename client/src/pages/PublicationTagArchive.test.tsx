import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ archive: { data: { tag: { id: 8, publicationId: 30001, name: "IA aplicada", slug: "ia-aplicada", group: "Tema" }, content: [{ id: 32, publicationId: 30001, title: "Aplicações de IA", slug: "aplicacoes", type: "guide", category: "Métodos", summary: "Conteúdo contextual." }] }, isLoading: false } }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { tagArchive: { useQuery: () => mocks.archive } } } }));

import PublicationTagArchive from "./PublicationTagArchive";

describe("PublicationTagArchive", () => {
  it("lista e abre somente conteúdos da tag e publicação selecionadas", () => {
    window.history.pushState({}, "", "/account/o-cafe-que-te-dei/tags/ia-aplicada");
    render(<PublicationTagArchive />);
    expect(screen.getByText("IA aplicada")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /rss desta tag/i })).toHaveAttribute("href", "/account/o-cafe-que-te-dei/tags/ia-aplicada/feed.xml");
    fireEvent.click(screen.getByRole("button", { name: /aplicações de ia/i }));
    expect(window.location.pathname).toBe("/account/o-cafe-que-te-dei/content/aplicacoes");
  });
});
