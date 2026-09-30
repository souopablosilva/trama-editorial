import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: {
    loading: false,
    isAuthenticated: true,
    user: { id: 7, role: "user", name: "Pablo Silva", email: "pablo@example.com" } as { id: number; role: string; name: string; email: string } | null,
    logout: vi.fn(),
  },
  login: vi.fn(),
  portfolio: null as any,
  invalidate: vi.fn(),
  createPublication: vi.fn(),
  cancelDeletion: vi.fn(),
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ accounts: { getBySlug: { invalidate: state.invalidate } } }),
    accounts: {
      getBySlug: { useQuery: () => ({ data: state.portfolio, isLoading: false }) },
      cancelDeletion: { useMutation: () => ({ mutate: state.cancelDeletion, isPending: false }) },
    },
    publications: { create: { useMutation: () => ({ mutate: state.createPublication, isPending: false }) } },
  },
}));
vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: (options?: { redirectOnUnauthenticated?: boolean }) => {
    if (options?.redirectOnUnauthenticated && !state.auth.loading && !state.auth.isAuthenticated) {
      state.login(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    }
    return state.auth;
  },
}));
vi.mock("@/const", () => ({ startLogin: state.login }));

import AccountOverviewPage from "./AccountOverviewPage";

const basePortfolio = {
  account: { id: 14, name: "Pablo Silva", slug: "pablo-silva", status: "active", deletionScheduledFor: null },
  role: "owner",
  license: { plan: "studio", status: "active", publicationLimit: 3, seatLimit: 4 },
  publications: [] as any[],
  members: [{ member: { id: 1, role: "owner" }, user: { id: 7, name: "Pablo Silva", email: "pablo@example.com" } }],
  auditEvents: [],
  isOperational: true,
  operationalBlock: null,
};

describe("AccountOverviewPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.auth.isAuthenticated = true;
    state.auth.user = { id: 7, role: "user", name: "Pablo Silva", email: "pablo@example.com" };
    state.portfolio = { ...basePortfolio };
    window.history.pushState({}, "", "/pablo-silva/admin");
  });

  it("conduz o onboarding de primeira publicação quando o portfólio está vazio", async () => {
    const user = userEvent.setup();
    render(<AccountOverviewPage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    expect(main.getByText("Crie sua primeira publicação.")).toBeInTheDocument();
    expect(main.getByText("Crie a publicação")).toBeInTheDocument();
    expect(main.getByText("Personalize no painel")).toBeInTheDocument();
    expect(main.getByText("Publique o primeiro conteúdo")).toBeInTheDocument();

    await user.type(main.getByLabelText("Nome"), "Tutoriais de IA");
    await user.type(main.getByLabelText("Descrição"), "IA que vira trabalho feito.");
    await user.click(main.getByRole("button", { name: /Criar minha publicação/i }));

    expect(state.createPublication).toHaveBeenCalledWith({
      accountSlug: "pablo-silva",
      publication: { name: "Tutoriais de IA", slug: "tutoriais-de-ia", description: "IA que vira trabalho feito." },
    });
  });

  it("lista publicações com ação de administrar e abrir", async () => {
    const user = userEvent.setup();
    state.portfolio = {
      ...basePortfolio,
      publications: [{ id: 1, name: "Tutoriais de IA", slug: "tutoriais-de-ia", description: "IA que vira trabalho feito." }],
    };
    render(<AccountOverviewPage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    expect(main.getByRole("heading", { name: "Escolha um contexto editorial" })).toBeInTheDocument();
    await user.click(main.getByRole("button", { name: /Administrar/i }));
    expect(window.location.pathname).toBe("/pablo-silva/tutoriais-de-ia/admin");
  });

  it("desabilita a criação quando o limite de publicações é atingido", () => {
    state.portfolio = {
      ...basePortfolio,
      license: { plan: "free", status: "active", publicationLimit: 1, seatLimit: 1 },
      publications: [{ id: 1, name: "Tutoriais de IA", slug: "tutoriais-de-ia", description: "IA que vira trabalho feito." }],
    };
    render(<AccountOverviewPage accountSlug="pablo-silva" />);

    expect(screen.getByRole("button", { name: /Limite atingido/i })).toBeDisabled();
  });

  it("redireciona para login quando não há sessão", () => {
    state.auth.isAuthenticated = false;
    state.auth.user = null;
    render(<AccountOverviewPage accountSlug="pablo-silva" />);

    expect(state.login).toHaveBeenCalledWith("/pablo-silva/admin");
    expect(screen.queryByText("Crie sua primeira publicação.")).not.toBeInTheDocument();
  });

  it("informa quando a conta não é encontrada", () => {
    state.portfolio = undefined;
    render(<AccountOverviewPage accountSlug="pablo-silva" />);

    expect(screen.getByText("Conta não encontrada")).toBeInTheDocument();
  });

  it("bloqueia a operação para conta suspensa", () => {
    state.portfolio = { ...basePortfolio, account: { ...basePortfolio.account, status: "suspended" }, isOperational: false, operationalBlock: "account_status" };
    render(<AccountOverviewPage accountSlug="pablo-silva" />);

    expect(screen.getByText("Este portfólio não está disponível para operação.")).toBeInTheDocument();
    expect(screen.getByText("Conta suspensa")).toBeInTheDocument();
  });

  it("bloqueia a operação para licença suspensa", () => {
    state.portfolio = { ...basePortfolio, license: { plan: "studio", status: "suspended", publicationLimit: 3, seatLimit: 4 }, isOperational: false, operationalBlock: "license_status" };
    render(<AccountOverviewPage accountSlug="pablo-silva" />);

    expect(screen.getByText("Este portfólio não está disponível para operação.")).toBeInTheDocument();
    expect(screen.getByText("Licença suspensa")).toBeInTheDocument();
  });

  it("mostra a janela de recuperação quando o encerramento está agendado", () => {
    state.portfolio = { ...basePortfolio, account: { ...basePortfolio.account, deletionScheduledFor: "2030-01-01T12:00:00.000Z" } };
    render(<AccountOverviewPage accountSlug="pablo-silva" />);

    expect(screen.getByText("Janela de recuperação")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cancelar encerramento/i })).toBeInTheDocument();
  });
});
