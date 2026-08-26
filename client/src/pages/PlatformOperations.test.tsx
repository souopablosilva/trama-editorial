import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  accounts: { data: [{ account: { id: 1, slug: "pablo-silva", name: "Pablo Silva", status: "active" }, license: { plan: "studio", status: "trial", publicationLimit: 10 }, owner: { name: "Pablo Silva" }, publicationCount: 2, memberCount: 3 }], isLoading: false },
  create: vi.fn(),
  updateStatus: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ platform: { accounts: { invalidate: state.invalidate } } }), platform: { accounts: { useQuery: () => state.accounts } }, accounts: { create: { useMutation: () => ({ mutate: state.create, isPending: false }) }, updateStatus: { useMutation: () => ({ mutate: state.updateStatus, isPending: false }) } } } }));

import PlatformOperations from "./PlatformOperations";

describe("PlatformOperations", () => {
  beforeEach(() => { vi.clearAllMocks(); state.auth.isAuthenticated = true; state.auth.user = { role: "admin" }; window.history.pushState({}, "", "/admin"); });

  it("lista contas, licença e abre o portfólio contextual da cliente", async () => {
    const user = userEvent.setup();
    render(<PlatformOperations />);
    expect(screen.getByRole("heading", { name: /operação da plataforma/i })).toBeInTheDocument();
    expect(screen.getByText("Pablo Silva")).toBeInTheDocument();
    expect(screen.getByText(/studio · em avaliação/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /abrir conta/i }));
    expect(window.location.pathname).toBe("/pablo-silva");
  });

  it("bloqueia a visão global para uma pessoa sem papel de plataforma", () => {
    state.auth.user = { role: "user" };
    render(<PlatformOperations />);
    expect(screen.getByRole("heading", { name: /entre para operar a plataforma/i })).toBeInTheDocument();
  });

  it("provisiona uma conta com proprietária, plano e limites iniciais", async () => {
    const user = userEvent.setup();
    render(<PlatformOperations />);
    await user.type(screen.getByLabelText("Nome da conta"), "Produto em foco");
    await user.type(screen.getByLabelText("E-mail da proprietária"), "cliente@example.com");
    await user.clear(screen.getByLabelText("Limite de publicações"));
    await user.type(screen.getByLabelText("Limite de publicações"), "4");
    await user.click(screen.getByRole("button", { name: /criar conta/i }));
    expect(state.create).toHaveBeenCalledWith({ name: "Produto em foco", slug: "produto-em-foco", ownerEmail: "cliente@example.com", plan: "starter", publicationLimit: 4, seatLimit: 3 });
  });

  it("altera o status somente da conta selecionada pela operação", async () => {
    const user = userEvent.setup();
    render(<PlatformOperations />);
    await user.selectOptions(screen.getByLabelText("Status de pablo-silva"), "suspended");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(state.updateStatus).toHaveBeenCalledWith({ accountSlug: "pablo-silva", status: "suspended" });
  });
});
