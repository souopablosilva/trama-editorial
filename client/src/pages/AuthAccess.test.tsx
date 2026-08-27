import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  login: vi.fn(),
  accept: vi.fn(),
  loginError: null as { message: string } | null,
  invitation: { data: { email: "pessoa@cliente.test", accountName: "Cliente", accountSlug: "cliente", expiresAt: new Date("2030-01-01") }, isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    auth: {
      login: { useMutation: () => ({ mutate: state.login, isPending: false, error: state.loginError }) },
      invitation: { useQuery: () => state.invitation },
      acceptInvitation: { useMutation: () => ({ mutate: state.accept, isPending: false, error: null }) },
    },
  },
}));

import { AcceptInvitationPage, LoginPage } from "./AuthAccess";

describe("acesso próprio do Trama", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.loginError = null;
    state.invitation = { data: { email: "pessoa@cliente.test", accountName: "Cliente", accountSlug: "cliente", expiresAt: new Date("2030-01-01") }, isLoading: false };
    window.history.pushState({}, "", "/acessar?retorno=%2Fadmin");
  });

  it("envia as credenciais ao contrato local de login", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("E-mail"), "admin@trama.test");
    await user.type(screen.getByLabelText("Senha"), "uma-senha-local-segura");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(state.login).toHaveBeenCalledWith({ email: "admin@trama.test", password: "uma-senha-local-segura" });
  });

  it("mostra a conta do convite e envia nome e senha sem expor o token", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/acessar/convite?token=ttttttttttttttttttttttttttttttttttttttttttt");
    render(<AcceptInvitationPage />);

    expect(screen.getByText(/Convite para Cliente/)).toBeInTheDocument();
    expect(screen.getByText("pessoa@cliente.test")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Seu nome"), "Pessoa convidada");
    await user.type(screen.getByLabelText("Senha"), "uma-senha-local-segura");
    await user.click(screen.getByRole("button", { name: "Aceitar convite" }));

    expect(state.accept).toHaveBeenCalledWith(expect.objectContaining({ name: "Pessoa convidada", password: "uma-senha-local-segura" }));
  });
});
