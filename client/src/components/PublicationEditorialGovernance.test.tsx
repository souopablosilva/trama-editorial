import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  addNote: vi.fn(),
  review: vi.fn(),
  restore: vi.fn(),
  revisions: [] as any[],
  notes: [] as any[],
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { notes: { invalidate: mocks.invalidate }, revisions: { invalidate: mocks.invalidate } } }),
    publications: {
      revisions: { useQuery: () => ({ data: mocks.revisions }) },
      notes: { useQuery: () => ({ data: mocks.notes }) },
      createNote: { useMutation: () => ({ mutate: mocks.addNote, isPending: false }) },
      review: { useMutation: () => ({ mutate: mocks.review }) },
      restoreRevision: { useMutation: () => ({ mutate: mocks.restore, isPending: false }) },
    },
  },
}));

import { PublicationEditorialGovernance } from "./PublicationEditorialGovernance";

describe("PublicationEditorialGovernance", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.revisions = []; mocks.notes = []; });

  it("envia notas e status de aprovação apenas com o slug e conteúdo da publicação em edição", () => {
    render(<PublicationEditorialGovernance publicationSlug="tutoriais-de-ia" contentId={21} />);

    fireEvent.change(screen.getByPlaceholderText("Adicionar nota para a equipe"), { target: { value: "Revisar introdução" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    fireEvent.click(screen.getByRole("button", { name: /aprovar/i }));

    expect(mocks.addNote).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", contentId: 21, message: "Revisar introdução" });
    expect(mocks.review).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", contentId: 21, status: "approved" });
  });

  it("restaura somente uma revisão do conteúdo contextual e mostra sua autoria", () => {
    mocks.revisions = [{ id: 8, version: 3, createdAt: new Date("2026-08-25T10:00:00Z"), authorUserId: 41 }];
    render(<PublicationEditorialGovernance publicationSlug="o-cafe-que-te-dei" contentId={54} />);

    expect(screen.getByText("Autoria contextual: #41")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Restaurar" }));

    expect(mocks.restore).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", contentId: 54, revisionId: 8 });
  });
});
