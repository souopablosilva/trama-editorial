import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  archive: vi.fn(),
  replaceRelations: vi.fn(),
  invalidate: vi.fn(),
  paths: { data: [], isLoading: false },
  content: { data: [{ id: 61, type: "guide", title: "Guia do Café", summary: "Conteúdo do caderno." }], isLoading: false },
  relations: { data: [], isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      adminLearningPaths: { useQuery: () => mocks.paths },
      learningPaths: { invalidate: mocks.invalidate },
      adminContent: { useQuery: () => mocks.content },
      relations: { useQuery: () => mocks.relations },
      createLearningPath: { useMutation: () => ({ mutate: mocks.create, isPending: false }) },
      updateLearningPath: { useMutation: () => ({ mutate: mocks.update, isPending: false }) },
      archiveLearningPath: { useMutation: () => ({ mutate: mocks.archive, isPending: false }) },
      replaceRelations: { useMutation: () => ({ mutate: mocks.replaceRelations, isPending: false }) },
      relatedContent: { invalidate: mocks.invalidate },
    },
    useUtils: () => ({ publications: { adminLearningPaths: { invalidate: mocks.invalidate }, learningPaths: { invalidate: mocks.invalidate }, relatedContent: { invalidate: mocks.invalidate } } }),
  },
}));

import PublicationPathsAdmin from "./PublicationPathsAdmin";

describe("PublicationPathsAdmin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, "", "/p/o-cafe-que-te-dei/admin/trilhas");
  });

  it("cria uma trilha apenas com conteúdo da publicação contextual", async () => {
    const user = userEvent.setup();
    render(<PublicationPathsAdmin />);

    expect(screen.getAllByRole("option", { name: /Guia do Café/ })).toHaveLength(2);
    expect(screen.queryByRole("option", { name: /Guia do Tutoriais de IA/ })).not.toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("Nome da trilha"), "Ritual de escrita");
    await user.type(screen.getByPlaceholderText("Qual transformação esta trilha entrega?"), "Uma sequência curta para o caderno.");
    await user.selectOptions(screen.getAllByRole("combobox")[0]!, "61");
    await user.click(screen.getByRole("button", { name: "Criar trilha" }));

    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      publicationSlug: "o-cafe-que-te-dei",
      path: expect.objectContaining({ title: "Ritual de escrita", items: [{ contentItemId: 61, note: null }] }),
    }));
  });
});
