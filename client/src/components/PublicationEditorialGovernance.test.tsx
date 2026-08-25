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
  currentReview: undefined as any,
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { notes: { invalidate: mocks.invalidate }, revisions: { invalidate: mocks.invalidate }, reviewStatus: { invalidate: mocks.invalidate } } }),
    publications: {
      revisions: { useQuery: () => ({ data: mocks.revisions }) },
      notes: { useQuery: () => ({ data: mocks.notes }) },
      reviewStatus: { useQuery: () => ({ data: mocks.currentReview }) },
      createNote: { useMutation: () => ({ mutate: mocks.addNote, isPending: false }) },
      review: { useMutation: () => ({ mutate: mocks.review }) },
      restoreRevision: { useMutation: () => ({ mutate: mocks.restore, isPending: false }) },
    },
  },
}));

import { PublicationEditorialGovernance } from "./PublicationEditorialGovernance";

describe("PublicationEditorialGovernance", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.revisions = []; mocks.notes = []; mocks.currentReview = undefined; });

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

  it("exibe a tarefa atual e solicita ajustes somente no conteúdo contextual", () => {
    mocks.currentReview = { status: "changes_requested", feedback: "Completar a evidência do case.", reviewedAt: new Date("2026-08-25T10:00:00Z") };
    render(<PublicationEditorialGovernance publicationSlug="tutoriais-de-ia" contentId={21} />);

    expect(screen.getByText("Alterações solicitadas")).toBeInTheDocument();
    expect(screen.getByText("Completar a evidência do case.")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Feedback ou tarefa para a revisão"), { target: { value: "Atualizar os exemplos." } });
    fireEvent.click(screen.getByRole("button", { name: "Solicitar ajustes" }));

    expect(mocks.review).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", contentId: 21, status: "changes_requested", feedback: "Atualizar os exemplos." });
  });
});
