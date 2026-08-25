import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  addNote: vi.fn(),
  review: vi.fn(),
  revisions: [],
  notes: [],
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { notes: { invalidate: mocks.invalidate }, revisions: { invalidate: mocks.invalidate } } }),
    publications: {
      revisions: { useQuery: () => ({ data: mocks.revisions }) },
      notes: { useQuery: () => ({ data: mocks.notes }) },
      createNote: { useMutation: () => ({ mutate: mocks.addNote, isPending: false }) },
      review: { useMutation: () => ({ mutate: mocks.review }) },
    },
  },
}));

import { PublicationEditorialGovernance } from "./PublicationEditorialGovernance";

describe("PublicationEditorialGovernance", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("envia notas e status de aprovação apenas com o slug e conteúdo da publicação em edição", () => {
    render(<PublicationEditorialGovernance publicationSlug="tutoriais-de-ia" contentId={21} />);

    fireEvent.change(screen.getByPlaceholderText("Adicionar nota para a equipe"), { target: { value: "Revisar introdução" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    fireEvent.click(screen.getByRole("button", { name: /aprovar/i }));

    expect(mocks.addNote).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", contentId: 21, message: "Revisar introdução" });
    expect(mocks.review).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", contentId: 21, status: "approved" });
  });
});
