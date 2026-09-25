import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  invalidate: vi.fn(),
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  tags: { data: [{ id: 1, name: "Caderno", slug: "caderno", group: "Formato" }], isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: () => mocks.publication },
      tags: { useQuery: () => mocks.tags },
      createTag: { useMutation: () => ({ mutate: mocks.create, isPending: false }) },
    },
    useUtils: () => ({ publications: { tags: { invalidate: mocks.invalidate } } }),
  },
}));

import PublicationTags from "./PublicationTags";

describe("PublicationTags", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.tags.data = [{ id: 1, name: "Caderno", slug: "caderno", group: "Formato" }];
    window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/tags");
  });

  it("lista e cria tags somente no contexto da publicação selecionada", async () => {
    const user = userEvent.setup();
    render(<PublicationTags />);

    expect(screen.getByRole("heading", { name: "O café que te dei" })).toBeInTheDocument();
    expect(screen.getByText("Taxonomia da publicação")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tags deste blog" })).toBeInTheDocument();
    expect(screen.getByText(/não será herdada por outra publicação/i)).toBeInTheDocument();
    expect(screen.getByText("Caderno")).toBeInTheDocument();
    expect(screen.queryByText("Automação")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Nome"), "Rituais");
    await user.selectOptions(screen.getByLabelText("Grupo"), "Público");
    await user.click(screen.getByRole("button", { name: "Criar tag" }));

    expect(mocks.create).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", name: "Rituais", group: "Público" });
  });

  it("mostra um estado vazio quando o blog não possui tags", () => {
    mocks.tags.data = [];
    render(<PublicationTags />);

    expect(screen.getByText("0 disponíveis")).toBeInTheDocument();
    expect(screen.getByText(/Nenhuma tag criada ainda/i)).toBeInTheDocument();
  });
});
