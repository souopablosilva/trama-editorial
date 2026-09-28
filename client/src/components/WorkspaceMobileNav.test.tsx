import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
  user: { name: "Pablo Silva", email: "pablo@trama.test" } as { name: string; email: string } | null,
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user, logout: mocks.logout }) }));

import { WorkspaceMobileNav } from "./WorkspaceMobileNav";

const publication = { name: "Tutoriais de IA", slug: "tutoriais-de-ia" };

describe("WorkspaceMobileNav", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { name: "Pablo Silva", email: "pablo@trama.test" };
    window.history.pushState({}, "", "/conta/tutoriais-de-ia/admin/content");
  });

  it("abre o painel com a navegação completa e o botão Sair", async () => {
    const user = userEvent.setup();
    render(<WorkspaceMobileNav publication={publication} accountSlug="conta" active="Conteúdo" />);

    expect(screen.queryByRole("button", { name: "Sair" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Abrir navegação" }));

    expect(screen.getByText("Tutoriais de IA")).toBeInTheDocument();
    for (const label of ["Visão geral", "Conteúdo", "Agenda", "Trilhas", "Templates", "Analytics", "Audiência", "Saúde", "Equipe", "Acesso Pro", "Integrações", "Configurações", "Sair"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
  });

  it("fecha o painel ao navegar para um item da navegação", async () => {
    const user = userEvent.setup();
    render(<WorkspaceMobileNav publication={publication} accountSlug="conta" active="Conteúdo" />);

    await user.click(screen.getByRole("button", { name: "Abrir navegação" }));
    await user.click(screen.getByRole("button", { name: "Agenda" }));

    expect(screen.queryByRole("button", { name: "Sair" })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/conta/tutoriais-de-ia/admin/schedule");
  });

  it("mantém o item ativo em destaque dentro do painel", async () => {
    const user = userEvent.setup();
    render(<WorkspaceMobileNav publication={publication} accountSlug="conta" active="Conteúdo" />);

    await user.click(screen.getByRole("button", { name: "Abrir navegação" }));

    expect(screen.getByRole("button", { name: "Conteúdo" })).toHaveClass("bg-white/10");
  });
});
