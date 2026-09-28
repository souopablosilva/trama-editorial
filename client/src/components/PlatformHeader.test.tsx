import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
  user: { name: "Pablo Silva", email: "pablo@trama.test" } as { name: string; email: string } | null,
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user, logout: mocks.logout }) }));

import { PlatformHeader } from "./PlatformHeader";

describe("PlatformHeader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = { name: "Pablo Silva", email: "pablo@trama.test" };
    Object.defineProperty(window.navigator, "language", { configurable: true, value: "pt-BR" });
    window.history.pushState({}, "", "/admin");
  });

  it("mostra o título da página", () => {
    render(<PlatformHeader title="Operação da plataforma" active="Analytics" />);
    expect(screen.getByText("Operação da plataforma")).toBeInTheDocument();
    expect(screen.getByText("Trama Editorial")).toBeInTheDocument();
  });

  it("abre a navegação mobile com os cinco destinos e o botão Sair", async () => {
    const user = userEvent.setup();
    render(<PlatformHeader title="Operação da plataforma" active="Analytics" />);

    await user.click(screen.getByRole("button", { name: "Abrir navegação" }));

    const navigation = screen.getByRole("navigation", { name: "Navegação da plataforma" });
    const items = ["Analytics", "Saúde", "Agenda", "Contas", "Equipe"];
    for (const item of items) expect(navigation).toContainElement(screen.getByRole("button", { name: item }));
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
    expect(screen.getByText("Pablo Silva")).toBeInTheDocument();
  });

  it("fecha o painel ao navegar para outra página", async () => {
    const user = userEvent.setup();
    render(<PlatformHeader title="Operação da plataforma" active="Analytics" />);

    await user.click(screen.getByRole("button", { name: "Abrir navegação" }));
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Saúde" }));
    expect(window.location.pathname).toBe("/admin/health");
    expect(screen.queryByRole("button", { name: "Sair" })).not.toBeInTheDocument();
  });
});
