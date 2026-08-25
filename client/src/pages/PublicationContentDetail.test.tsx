import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock("@/lib/documentMeta", () => ({ useDocumentMeta: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: {
  getBySlug: { useQuery: () => ({ data: { id: 30001, name: "O café que te dei", description: "Caderno de campo." }, isLoading: false }) },
  contentBySlug: { useQuery: () => ({ data: { id: 9, title: "O gesto de coar", slug: "o-gesto-de-coar", type: "news", category: "Cafés", summary: "Uma leitura.", duration: "5 min", body: "Conteúdo", richContent: "" }, isLoading: false }) },
  relatedContent: { useQuery: () => ({ data: [{ id: 11, title: "A pausa", slug: "a-pausa", type: "guide", category: "Bastidores", summary: "Outra leitura." }] }) },
  trackContentEvent: { useMutation: () => ({ mutate: mocks.track }) },
} } }));

import PublicationContentDetail from "./PublicationContentDetail";

describe("PublicationContentDetail", () => {
  beforeEach(() => { mocks.track.mockReset(); window.history.pushState({}, "", "/p/o-cafe-que-te-dei/conteudo/o-gesto-de-coar"); });

  it("registra leitura e abertura de recomendação com o slug da publicação", () => {
    render(<PublicationContentDetail />);

    expect(mocks.track).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", contentId: 9, eventType: "view" }));
    fireEvent.click(screen.getByRole("button", { name: /a pausa/i }));
    expect(mocks.track).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", contentId: 11, eventType: "related_open" }));
  });
});
