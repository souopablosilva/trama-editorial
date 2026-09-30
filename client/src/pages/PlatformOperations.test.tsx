import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  accounts: { data: [{ account: { id: 1, slug: "pablo-silva", name: "Pablo Silva", status: "active" }, license: { plan: "studio", status: "trial", publicationLimit: 10 }, owner: { name: "Pablo Silva" }, publicationCount: 2, memberCount: 3 }, { account: { id: 2, slug: "cafe-editorial", name: "Café Editorial", status: "suspended" }, license: { plan: "starter", status: "suspended", publicationLimit: 1 }, owner: { name: "Sofia Costa", email: "sofia@cafe.example" }, publicationCount: 1, memberCount: 1 }], isLoading: false },
  audit: { data: [{ event: { id: 8, action: "license.update", summary: "Licença atualizada.", createdAt: new Date("2030-01-02T12:00:00.000Z") }, account: { id: 1, name: "Pablo Silva", slug: "pablo-silva" }, actor: { id: 7, name: "Pablo Silva", email: "pablo@example.com" } }], isLoading: false },
  emailDelivery: { data: { eventCounts: [{ eventType: "email.delivered", total: 3 }, { eventType: "email.bounced", total: 1 }], activeSuppressionTotal: 1, suppressions: [{ id: 1, email: "bounce@example.com" }], events: [{ id: 4, eventType: "email.bounced", recipientEmail: "bounce@example.com", category: "password-reset", detail: "Mailbox unavailable", occurredAt: new Date("2030-01-03T12:00:00.000Z") }] }, isLoading: false },
  create: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ platform: { accounts: { invalidate: state.invalidate } } }), platform: { accounts: { useQuery: () => state.accounts }, auditEvents: { useQuery: () => state.audit }, emailDelivery: { useQuery: () => state.emailDelivery } }, accounts: { mine: { useQuery: () => ({ data: [{ account: { id: 9, slug: "minha-conta", name: "Minha Conta" } }], isLoading: false }) }, create: { useMutation: () => ({ mutate: state.create, isPending: false }) } } } }));

import PlatformOperations from "./PlatformOperations";

describe("PlatformOperations", () => {
  beforeEach(() => { vi.clearAllMocks(); state.auth.isAuthenticated = true; state.auth.user = { role: "admin" }; state.accounts.data = [{ account: { id: 1, slug: "pablo-silva", name: "Pablo Silva", status: "active" }, license: { plan: "studio", status: "trial", publicationLimit: 10 }, owner: { name: "Pablo Silva" }, publicationCount: 2, memberCount: 3 }, { account: { id: 2, slug: "cafe-editorial", name: "Café Editorial", status: "suspended" }, license: { plan: "starter", status: "suspended", publicationLimit: 1 }, owner: { name: "Sofia Costa", email: "sofia@cafe.example" }, publicationCount: 1, memberCount: 1 }]; window.history.pushState({}, "", "/admin"); });

  it("lista contas, licença e abre o detalhe operacional sem entrar no portfólio da proprietária", async () => {
    const user = userEvent.setup();
    render(<PlatformOperations />);
    expect(screen.getByRole("heading", { name: /contas da plataforma/i })).toBeInTheDocument();
    expect(screen.getAllByText("Pablo Silva").length).toBeGreaterThan(0);
    expect(screen.getByText(/studio · em avaliação/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /ver detalhes/i })[0]);
    expect(window.location.pathname).toBe("/admin/accounts/pablo-silva");
  });

  it("redireciona pessoa sem papel de plataforma para o painel da própria conta", () => {
    state.auth.user = { role: "user" };
    render(<PlatformOperations />);
    expect(screen.queryByRole("heading", { name: /contas da plataforma/i })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/minha-conta/admin");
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

  it("atualiza os limites de publicações e assentos ao trocar o plano", async () => {
    const user = userEvent.setup();
    render(<PlatformOperations />);
    expect(screen.getByLabelText("Limite de publicações")).toHaveValue(1);
    expect(screen.getByLabelText("Limite de assentos")).toHaveValue(3);
    await user.selectOptions(screen.getByLabelText("Plano"), "studio");
    expect(screen.getByLabelText("Limite de publicações")).toHaveValue(10);
    expect(screen.getByLabelText("Limite de assentos")).toHaveValue(10);
    await user.selectOptions(screen.getByLabelText("Plano"), "free");
    expect(screen.getByLabelText("Limite de publicações")).toHaveValue(1);
    expect(screen.getByLabelText("Limite de assentos")).toHaveValue(1);
  });

  it("busca e filtra contas sem exibir portfólios fora do recorte operacional", async () => {
    const user = userEvent.setup();
    render(<PlatformOperations />);

    await user.type(screen.getByLabelText("Buscar contas"), "sofia");
    expect(screen.getByText("Café Editorial")).toBeInTheDocument();
    expect(screen.queryByText("Pablo Silva")).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Buscar contas"));
    await user.selectOptions(screen.getByLabelText("Filtrar por status"), "suspended");
    expect(screen.getByText("Café Editorial")).toBeInTheDocument();
    expect(screen.queryByText("Pablo Silva")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Filtrar por plano"), "studio");
    expect(screen.getByText(/nenhuma conta corresponde aos filtros/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /limpar/i }));
    expect(screen.getAllByText("Pablo Silva").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Café Editorial").length).toBeGreaterThan(0);
  });

  it("mostra os eventos recentes com conta e autoria e abre o contexto relacionado", async () => {
    const user = userEvent.setup();
    render(<PlatformOperations />);
    expect(screen.getByRole("heading", { name: /operações recentes/i })).toBeInTheDocument();
    expect(screen.getByText("Licença atualizada.")).toBeInTheDocument();
    expect(screen.getAllByText("Pablo Silva").length).toBeGreaterThan(1);
    await user.click(screen.getAllByRole("button", { name: "Pablo Silva" }).at(-1)!);
    expect(window.location.pathname).toBe("/admin/accounts/pablo-silva");
  });

  it("mostra entregas, problemas e supressões recebidos da Resend", () => {
    render(<PlatformOperations />);
    expect(screen.getByRole("heading", { name: /saúde dos e-mails/i })).toBeInTheDocument();
    expect(screen.getByText("email.bounced")).toBeInTheDocument();
    expect(screen.getByText(/bounce@example.com/)).toBeInTheDocument();
  });
});
