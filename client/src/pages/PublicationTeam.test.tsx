import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { user: { role: "admin" }, loading: false, isAuthenticated: true },
  publication: { data: { id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei" }, isLoading: false },
  team: { data: [{ member: { id: 3, role: "editor" }, user: { id: 11, name: "Editora do café", email: "editora@cafe.example" } }], isLoading: false },
  assign: { mutate: vi.fn(), isPending: false },
  invalidate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: () => mocks.publication },
      teamMembers: { useQuery: () => mocks.team },
      assignTeamRole: { useMutation: () => mocks.assign },
    },
    useUtils: () => ({ publications: { teamMembers: { invalidate: mocks.invalidate } } }),
  },
}));

import PublicationTeam from "./PublicationTeam";

describe("PublicationTeam", () => {
  beforeEach(() => {
    mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true };
    window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/team");
  });

  it("mostra apenas a equipe da publicação selecionada", () => {
    render(<PublicationTeam />);
    expect(screen.getByText("Governança editorial")).toBeInTheDocument();
    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    expect(screen.getByText("Editora do café")).toBeInTheDocument();
    expect(screen.getByLabelText("Papel de editora@cafe.example")).toHaveValue("editor");
  });

  it("atribui um papel no contexto da publicação selecionada", async () => {
    const user = userEvent.setup();
    render(<PublicationTeam />);
    await user.type(screen.getByLabelText("E-mail da pessoa"), "autora@cafe.example");
    await user.selectOptions(screen.getByLabelText("Papel"), "author");
    await user.click(screen.getByRole("button", { name: /salvar papel/i }));
    expect(mocks.assign.mutate).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", email: "autora@cafe.example", role: "author" });
  });
});
