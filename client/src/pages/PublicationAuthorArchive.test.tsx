import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ archiveInput: vi.fn(), archive: { data: { author: { id: 9, name: "Autora do café", role: "author" }, content: [{ id: 41, type: "news", category: "Café", slug: "cronica-do-cafe", title: "Crônica do café", summary: "Uma crônica contextual do café." }] }, isLoading: false } }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { authorArchive: { useQuery: (input: unknown) => { mocks.archiveInput(input); return mocks.archive; } } } } }));

import PublicationAuthorArchive from "./PublicationAuthorArchive";

describe("PublicationAuthorArchive", () => {
  beforeEach(() => { mocks.archiveInput.mockReset(); window.history.pushState({}, "", "/account/o-cafe-que-te-dei/author/9"); });
  it("exibe somente a autoria e os conteúdos da publicação atual", () => {
    render(<PublicationAuthorArchive />);
    expect(screen.getByText("Autora do café")).toBeInTheDocument();
    expect(screen.getByText("Crônica do café")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Crônica do café/ })).toHaveAttribute("href", "/account/o-cafe-que-te-dei/content/cronica-do-cafe");
    expect(mocks.archiveInput).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", authorUserId: 9 });
  });
});
