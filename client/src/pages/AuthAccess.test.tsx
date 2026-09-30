import userEvent from "@testing-library/user-event";
import { act, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  publicConfiguration: { data: { turnstileSiteKey: null as string | null } },
  login: vi.fn(),
  signup: vi.fn(),
  verifyEmail: vi.fn(),
  requestReset: vi.fn(),
  reset: vi.fn(),
  accept: vi.fn(),
  setMeData: vi.fn(),
  invalidateMe: vi.fn(),
  loginError: null as { message: string } | null,
  passwordReset: { data: { email: "pessoa@trama.test", expiresAt: new Date("2030-01-01") }, isLoading: false },
  invitation: { data: { email: "pessoa@cliente.test", accountName: "Cliente", accountSlug: "cliente", expiresAt: new Date("2030-01-01") }, isLoading: false },
  emailVerification: { data: { email: "pessoa@trama.test", expiresAt: new Date("2030-01-01") }, isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ auth: { me: { setData: state.setMeData, invalidate: state.invalidateMe } } }),
    system: { publicConfiguration: { useQuery: () => state.publicConfiguration } },
    auth: {
      login: { useMutation: (options: { onSuccess: (result: { user: { role: string } }) => void }) => ({ mutate: (payload: unknown) => { state.login(payload); options.onSuccess({ user: { role: "admin" } }); }, isPending: false, error: state.loginError }) },
      signup: { useMutation: (options: { onSuccess: (result: { user: { role: string }; account: { slug: string }; verificationDelivery: { status: string } }) => void }) => ({ mutate: (payload: unknown) => { state.signup(payload); options.onSuccess({ user: { role: "user" }, account: { slug: "estudio-editorial" }, verificationDelivery: { status: "sent" } }); }, isPending: false, error: null }) },
      emailVerification: { useQuery: () => state.emailVerification },
      verifyEmail: { useMutation: (options: { onSuccess: (result: { user: { role: string }; accountSlug: string | null }) => void }) => ({ mutate: (payload: unknown) => { state.verifyEmail(payload); options.onSuccess({ user: { role: "user" }, accountSlug: "pablo-silva" }); }, isPending: false, error: null }) },
      requestPasswordReset: { useMutation: () => ({ mutate: state.requestReset, isPending: false, error: null }) },
      passwordReset: { useQuery: () => state.passwordReset },
      resetPassword: { useMutation: (options: { onSuccess: (result: { user: { role: string } }) => void }) => ({ mutate: (payload: unknown) => { state.reset(payload); options.onSuccess({ user: { role: "admin" } }); }, isPending: false, error: null }) },
      invitation: { useQuery: () => state.invitation },
      acceptInvitation: { useMutation: (options: { onSuccess: (result: { user: { role: string }; accountSlug: string }) => void }) => ({ mutate: (payload: unknown) => { state.accept(payload); options.onSuccess({ user: { role: "user" }, accountSlug: "cliente" }); }, isPending: false, error: null }) },
    },
  },
}));

import { AcceptInvitationPage, CreateAccountPage, LoginPage, ResetPasswordPage, VerifyEmailPage } from "./AuthAccess";

describe("acesso próprio do Trama", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.loginError = null;
    state.publicConfiguration.data.turnstileSiteKey = null;
    delete window.turnstile;
    state.passwordReset = { data: { email: "pessoa@trama.test", expiresAt: new Date("2030-01-01") }, isLoading: false };
    state.invitation = { data: { email: "pessoa@cliente.test", accountName: "Cliente", accountSlug: "cliente", expiresAt: new Date("2030-01-01") }, isLoading: false };
    Object.defineProperty(window.navigator, "language", { configurable: true, value: "pt-BR" });
    window.history.pushState({}, "", "/login?returnTo=%2Fadmin");
  });

  it("envia as credenciais ao contrato local de login", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("E-mail"), "admin@trama.test");
    await user.type(screen.getByLabelText("Senha"), "uma-senha-local-segura");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(state.login).toHaveBeenCalledWith({ email: "admin@trama.test", password: "uma-senha-local-segura", scope: "platform" });
    expect(document.documentElement.lang).toBe("pt-BR");
  });

  it("usa o escopo da plataforma no login direto do superadministrador", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/admin");
    render(<LoginPage adminOnly />);

    expect(screen.getByRole("heading", { name: "Entrar para operar a plataforma" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cadastrar-se" })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("E-mail"), "admin@trama.test");
    await user.type(screen.getByLabelText("Senha"), "uma-senha-local-segura");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(state.login).toHaveBeenCalledWith({ email: "admin@trama.test", password: "uma-senha-local-segura", scope: "platform" });
  });

  it("carrega inglês para qualquer locale que não seja português brasileiro", () => {
    Object.defineProperty(window.navigator, "language", { configurable: true, value: "en-US" });
    render(<LoginPage />);

    expect(screen.getByRole("heading", { name: "Sign in to your account" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Email address")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en-US");
  });

  it("abre o fluxo de recuperação e envia o idioma do sistema", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Esqueceu sua senha?" }));
    await user.type(screen.getByLabelText("E-mail"), "pessoa@trama.test");
    await user.click(screen.getByRole("button", { name: "Enviar instruções" }));

    expect(state.requestReset).toHaveBeenCalledWith({ email: "pessoa@trama.test", language: "pt-BR" });
  });

  it("envia a nova senha usando o token da URL", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/reset-password?token=rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr");
    render(<ResetPasswordPage />);

    await user.type(screen.getByLabelText("Nova senha"), "uma-senha-nova-segura");
    await user.type(screen.getByLabelText("Confirme a nova senha"), "uma-senha-nova-segura");
    await user.click(screen.getByRole("button", { name: "Redefinir senha" }));

    expect(state.reset).toHaveBeenCalledWith({ token: "rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr", password: "uma-senha-nova-segura" });
  });

  it("cria uma conta gratuita com um portfólio próprio", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/create-account");
    render(<CreateAccountPage />);

    await user.type(screen.getByLabelText("Nome completo"), "Pessoa autora");
    await user.type(screen.getByLabelText("E-mail de trabalho"), "autora@trama.test");
    await user.type(screen.getByLabelText("Senha"), "uma-senha-local-segura");
    await user.type(screen.getByLabelText("Confirme a nova senha"), "uma-senha-local-segura");
    await user.type(screen.getByLabelText("Nome da conta"), "Estúdio Editorial");
    expect(screen.getByLabelText("Endereço da conta")).toHaveValue("estudio-editorial");
    await user.click(screen.getByRole("button", { name: "Criar conta gratuita" }));

    expect(state.signup).toHaveBeenCalledWith({ name: "Pessoa autora", email: "autora@trama.test", password: "uma-senha-local-segura", accountName: "Estúdio Editorial", accountSlug: "estudio-editorial", language: "pt-BR" });
  });

  it("envia o token Turnstile quando a proteção está configurada", async () => {
    const user = userEvent.setup();
    let resolveChallenge: ((token: string) => void) | undefined;
    state.publicConfiguration.data.turnstileSiteKey = "site-key";
    window.turnstile = {
      render: vi.fn((_container, options) => { resolveChallenge = options.callback; return "widget-1"; }),
      remove: vi.fn(),
    };
    window.history.pushState({}, "", "/create-account");
    render(<CreateAccountPage />);
    await waitFor(() => expect(window.turnstile?.render).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Criar conta gratuita" })).toBeDisabled();
    await act(async () => resolveChallenge?.("verified-challenge"));

    await user.type(screen.getByLabelText("Nome completo"), "Pessoa autora");
    await user.type(screen.getByLabelText("E-mail de trabalho"), "autora@trama.test");
    await user.type(screen.getByLabelText("Senha"), "uma-senha-local-segura");
    await user.type(screen.getByLabelText("Confirme a nova senha"), "uma-senha-local-segura");
    await user.type(screen.getByLabelText("Nome da conta"), "Estúdio Editorial");
    await user.click(screen.getByRole("button", { name: "Criar conta gratuita" }));

    expect(state.signup).toHaveBeenCalledWith(expect.objectContaining({ challengeToken: "verified-challenge" }));
  });

  it("confirma o e-mail usando o token da URL", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", `/verify-email?token=${"v".repeat(43)}`);
    render(<VerifyEmailPage />);

    expect(screen.getByText("pessoa@trama.test")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirmar e-mail" }));

    expect(state.verifyEmail).toHaveBeenCalledWith({ token: "v".repeat(43) });
  });

  it("mostra a conta do convite e envia nome e senha sem expor o token", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/accept-invitation?token=ttttttttttttttttttttttttttttttttttttttttttt");
    render(<AcceptInvitationPage />);

    expect(screen.getByRole("main")).toHaveClass("bg-[#F3F5F7]");
    expect(screen.getByRole("heading", { name: "Defina seu acesso" })).toHaveClass("font-display");
    expect(screen.getByRole("button", { name: "Aceitar convite" })).toHaveClass("bg-[#277E76]");
    expect(screen.getByText(/Convite para Cliente/)).toBeInTheDocument();
    expect(screen.getByText("pessoa@cliente.test")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Seu nome"), "Pessoa convidada");
    await user.type(screen.getByLabelText("Senha"), "uma-senha-local-segura");
    await user.click(screen.getByRole("button", { name: "Aceitar convite" }));

    expect(state.accept).toHaveBeenCalledWith(expect.objectContaining({ name: "Pessoa convidada", password: "uma-senha-local-segura" }));
  });

  it("atualiza a sessão local e redireciona ao destino salvo após o login", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/login?returnTo=%2Fadmin%2Faccounts");
    render(<LoginPage />);

    await user.type(screen.getByLabelText("E-mail"), "admin@trama.test");
    await user.type(screen.getByLabelText("Senha"), "uma-senha-local-segura");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => expect(state.setMeData).toHaveBeenCalledWith(undefined, { role: "admin", activeImpersonation: null }));
    expect(window.location.pathname).toBe("/admin/accounts");
  });
});
