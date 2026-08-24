import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPersistedContentPreview } from "@/lib/contentPreview";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { adminContent: { invalidate: mocks.invalidate } } }),
    publications: {
      getBySlug: { useQuery: () => ({ data: { id: 1, name: "Tutoriais de IA" } }) },
      tags: { useQuery: () => ({ data: [] }) },
      contentForAdmin: { useQuery: () => ({ data: undefined }) },
      createContent: { useMutation: () => ({ mutate: mocks.create, isPending: false }) },
      updateContent: { useMutation: () => ({ mutate: mocks.update, isPending: false }) },
    },
  },
}));

vi.mock("@/components/RichContentEditor", () => ({ default: ({ onChange }: { onChange: (rich: string, plain: string) => void }) => <textarea aria-label="Conteúdo rico" onChange={event => onChange("{}", event.target.value)} /> }));
vi.mock("@/components/ContentToolPicker", () => ({ default: () => <div /> }));
vi.mock("@/components/ContentTagPicker", () => ({ default: () => <div /> }));
vi.mock("@/components/PublicationEditorialGovernance", () => ({ PublicationEditorialGovernance: () => <div /> }));

import PublicationEditor from "./PublicationEditor";

describe("PublicationEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, "", "/p/tutoriais-de-ia/admin/editor");
    window.localStorage.clear();
  });

  it("abre a prévia por ação declarativa e persiste o rascunho contextual", async () => {
    const user = userEvent.setup();
    const openPreview = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<PublicationEditor />);

    await user.type(screen.getByPlaceholderText("Título do conteúdo"), "Guia de preview contextual");
    await user.type(screen.getByPlaceholderText("Resumo"), "Resumo suficiente para validar a prévia contextual.");
    await user.click(screen.getByRole("button", { name: /ver preview/i }));

    expect(openPreview).toHaveBeenCalledWith(expect.stringMatching(/^\/preview\//), "_blank", "noopener,noreferrer");
    const url = openPreview.mock.calls[0]?.[0] ?? "";
    const preview = getPersistedContentPreview(String(url).split("/").pop());
    expect(preview).toMatchObject({ title: "Guia de preview contextual", summary: "Resumo suficiente para validar a prévia contextual.", type: "guide", status: "draft" });
  });
});
