import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ publication: { data: { id: 30001, name: "O café que te dei" } }, contentInput: vi.fn(), content: { data: [{ id: 7, type: "guide", category: "Café", slug: "guia-do-cafe", title: "Guia do café", summary: "Resumo do guia contextual de café." }], isLoading: false } }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getBySlug: { useQuery: () => mocks.publication }, content: { useQuery: (input: unknown) => { mocks.contentInput(input); return mocks.content; } } } } }));

import PublicationArchive from "./PublicationArchive";

describe("PublicationArchive", () => {
  beforeEach(() => { mocks.contentInput.mockReset(); window.history.pushState({}, "", "/account/o-cafe-que-te-dei/archive"); });

  it("lista e filtra apenas o acervo da publicação selecionada", () => {
    render(<PublicationArchive />);
    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    expect(screen.getByText("Guia do café")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Guia do café/ })).toHaveAttribute("href", "/account/o-cafe-que-te-dei/content/guia-do-cafe");
    expect(mocks.contentInput).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei" }));
    fireEvent.click(screen.getByRole("button", { name: "Guias" }));
    expect(mocks.contentInput).toHaveBeenLastCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", type: "guide" }));
  });
});
