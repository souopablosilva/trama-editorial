import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  archive: vi.fn(),
  duplicate: vi.fn(),
  invalidate: vi.fn(),
  setMeData: vi.fn(),
  invalidateMe: vi.fn(),
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  content: { data: [
    { id: 41, type: "news", status: "draft", title: "Rascunho do Café", summary: "Anotação privada do caderno." },
    { id: 42, type: "workflow", status: "published", title: "Roteiro do Café", summary: "Fluxo publicado do caderno." },
  ], isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: () => mocks.publication },
      adminContent: { useQuery: () => mocks.content },
      archiveContent: { useMutation: () => ({ mutate: mocks.archive, isPending: false }) },
      duplicateContent: { useMutation: () => ({ mutate: mocks.duplicate, isPending: false }) },
    },
    auth: { me: { useQuery: () => ({ data: { name: "Pablo Silva", email: "pablo@trama.test" }, isLoading: false }) }, logout: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) } },
    useUtils: () => ({ publications: { adminContent: { invalidate: mocks.invalidate } }, auth: { me: { setData: mocks.setMeData, invalidate: mocks.invalidateMe } } }),
  },
}));

import PublicationContentManager from "./PublicationContentManager";

describe("PublicationContentManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/content");
  });

  it("filtra e arquiva apenas o acervo contextual selecionado", async () => {
    const user = userEvent.setup();
    render(<PublicationContentManager />);

    expect(screen.getByRole("heading", { name: "O café que te dei" })).toBeInTheDocument();
    expect(screen.getByText("Rascunho do Café")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo do Tutoriais de IA")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Buscar conteúdo"), "roteiro");
    expect(screen.getByText("Roteiro do Café")).toBeInTheDocument();
    expect(screen.queryByText("Rascunho do Café")).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText("Buscar conteúdo"));

    await user.selectOptions(screen.getByLabelText("Tipo"), "workflow");
    expect(screen.getByText("Roteiro do Café")).toBeInTheDocument();
    expect(screen.queryByText("Rascunho do Café")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Tipo"), "all");
    await user.click(screen.getByRole("button", { name: "Duplicar Rascunho do Café" }));
    expect(mocks.duplicate).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", contentId: 41 });
    await user.click(screen.getByRole("button", { name: "Arquivar Rascunho do Café" }));
    expect(mocks.archive).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", contentId: 41 });
  });
});
