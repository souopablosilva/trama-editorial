import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  archive: vi.fn(),
  duplicate: vi.fn(),
  replaceRelations: vi.fn(),
  invalidate: vi.fn(),
  paths: { data: [] as any[], isLoading: false },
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
      duplicateLearningPath: { useMutation: (options: any) => ({ mutate: (input: any) => { mocks.duplicate(input); mocks.paths.data = [...mocks.paths.data, { id: 92, title: "Trilha do Café (cópia)", slug: "trilha-do-cafe-copia-teste", summary: "Jornada contextual", category: "Escrita", level: "Começando", estimatedDuration: "30 min", coverImageUrl: null, status: "draft", featured: false, items: [{ contentItemId: 61, note: null }] }]; options?.onSuccess?.({ success: true, id: 92 }); }, isPending: false }) },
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
    mocks.paths.data = [];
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

  it("duplica uma trilha no mesmo blog como rascunho", async () => {
    const user = userEvent.setup();
    mocks.paths.data = [{ id: 91, title: "Trilha do Café", slug: "trilha-do-cafe", summary: "Jornada contextual", category: "Escrita", level: "Começando", estimatedDuration: "30 min", coverImageUrl: null, status: "published", featured: true, items: [{ contentItemId: 61, note: null }] }] as any;
    const view = render(<PublicationPathsAdmin />);

    await user.click(screen.getByRole("button", { name: "Duplicar como rascunho" }));
    expect(mocks.duplicate).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", id: 91 });
    expect(mocks.invalidate).toHaveBeenCalled();

    view.rerender(<PublicationPathsAdmin />);
    expect(screen.getByText("Trilha do Café (cópia)")).toBeInTheDocument();
    expect(screen.getByText("Rascunho")).toBeInTheDocument();
  });
});
