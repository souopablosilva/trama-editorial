import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "user" } as { role: string } | null },
  portfolio: { data: { account: { id: 1, slug: "pablo-silva", name: "Pablo Silva", status: "active", deletionRequestedAt: null as Date | null, deletionScheduledFor: null as Date | null, deletionRequestedByUserId: null as number | null }, role: "owner", isOperational: true, license: { plan: "studio", status: "trial", publicationLimit: 10, seatLimit: 3 }, members: [{ member: { id: 1, role: "owner" }, user: { id: 7, name: "Pablo Silva", email: "pablo@example.com" } }], auditEvents: [{ event: { id: 1, action: "account.create", summary: "Conta criada.", createdAt: new Date("2030-01-02T12:00:00.000Z") }, actor: { id: 7, name: "Pablo Silva", email: "pablo@example.com" } }], publications: [{ id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito." }] }, isLoading: false },
  create: vi.fn(),
  updateLicense: vi.fn(),
  assignMember: vi.fn(),
  requestDeletion: vi.fn(),
  cancelDeletion: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ accounts: { getBySlug: { invalidate: state.invalidate } } }), accounts: { getBySlug: { useQuery: () => state.portfolio }, updateLicense: { useMutation: () => ({ mutate: state.updateLicense, isPending: false }) }, assignMemberRole: { useMutation: () => ({ mutate: state.assignMember, isPending: false }) }, requestDeletion: { useMutation: () => ({ mutate: state.requestDeletion, isPending: false }) }, cancelDeletion: { useMutation: () => ({ mutate: state.cancelDeletion, isPending: false }) } }, publications: { create: { useMutation: () => ({ mutate: state.create, isPending: false }) } } } }));

import AccountWorkspace from "./AccountWorkspace";

describe("AccountWorkspace", () => {
  beforeEach(() => { vi.clearAllMocks(); state.auth.isAuthenticated = true; state.auth.user = { role: "user" }; state.portfolio.data.account.status = "active"; state.portfolio.data.account.deletionRequestedAt = null; state.portfolio.data.account.deletionScheduledFor = null; state.portfolio.data.account.deletionRequestedByUserId = null; state.portfolio.data.license.status = "trial"; state.portfolio.data.license.publicationLimit = 10; state.portfolio.data.license.seatLimit = 3; state.portfolio.data.isOperational = true; (state.portfolio.data as any).operationalBlock = null; window.history.pushState({}, "", "/pablo-silva"); });

  it("abre o workspace canônico da publicação escolhida", async () => {
    const user = userEvent.setup();
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    expect(screen.getByRole("heading", { name: "Pablo Silva" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /administrar/i }));
    expect(window.location.pathname).toBe("/pablo-silva/tutoriais-de-ia/admin");
  });

  it("abre o site da publicação pela rota canônica da conta", async () => {
    const user = userEvent.setup();
    render(<AccountWorkspace accountSlug="pablo-silva" />);

    await user.click(screen.getByRole("button", { name: "Abrir Tutoriais de IA" }));
    expect(window.location.pathname).toBe("/pablo-silva/tutoriais-de-ia");
  });

  it("cria publicação usando o slug da conta, sem vazar para outro portfólio", async () => {
    const user = userEvent.setup();
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    await user.type(screen.getByLabelText("Nome"), "Produto em foco");
    await user.type(screen.getByLabelText("Descrição"), "Uma publicação para práticas de produto.");
    await user.click(screen.getByRole("button", { name: /criar publicação/i }));
    expect(state.create).toHaveBeenCalledWith({ accountSlug: "pablo-silva", publication: { name: "Produto em foco", slug: "produto-em-foco", description: "Uma publicação para práticas de produto." } });
  });

  it("permite que a operação ajuste somente a licença da conta exibida", async () => {
    const user = userEvent.setup();
    state.auth.user = { role: "admin" };
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    await user.clear(screen.getByLabelText("Limite de assentos"));
    await user.type(screen.getByLabelText("Limite de assentos"), "5");
    await user.click(screen.getByRole("button", { name: /salvar licença/i }));
    expect(state.updateLicense).toHaveBeenCalledWith({ accountSlug: "pablo-silva", license: expect.objectContaining({ plan: "studio", status: "trial", publicationLimit: 10, seatLimit: 5 }) });
  });

  it("atribui uma pessoa à própria conta sem misturar o portfólio", async () => {
    const user = userEvent.setup();
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    await user.type(screen.getByPlaceholderText("pessoa@empresa.com"), "nova@example.com");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(state.assignMember).toHaveBeenCalledWith({ accountSlug: "pablo-silva", email: "nova@example.com", role: "member" });
  });

  it("mostra o bloqueio operacional sem expor publicações quando a conta está suspensa", () => {
    state.portfolio.data.account.status = "suspended";
    state.portfolio.data.isOperational = false;
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    expect(screen.getByRole("heading", { name: /este portfólio não está disponível/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /criar publicação/i })).not.toBeInTheDocument();
  });

  it("informa a licença suspensa sem expor ações operacionais do portfólio", () => {
    state.portfolio.data.license.status = "suspended";
    state.portfolio.data.isOperational = false;
    (state.portfolio.data as any).operationalBlock = "license_status";
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    expect(screen.getByText(/licença suspensa/i)).toBeInTheDocument();
    expect(screen.getByText(/licença da conta/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /criar publicação/i })).not.toBeInTheDocument();
  });

  it("mostra a capacidade e bloqueia a criação quando a conta alcança o limite da licença", () => {
    state.portfolio.data.license.publicationLimit = 1;
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
    expect(screen.getByText(/limite de publicações atingido/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /limite atingido/i })).toBeDisabled();
    expect(screen.getByLabelText("Nome")).toBeDisabled();
  });

  it("mostra a capacidade e bloqueia novas integrantes quando a conta alcança o limite de assentos", () => {
    state.portfolio.data.license.seatLimit = 1;
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    expect(screen.getByText("1 / 1 assento(s)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /limite atingido/i })).toBeDisabled();
    expect(screen.getByPlaceholderText("pessoa@empresa.com")).toBeDisabled();
  });

  it("exige o slug exato antes de agendar a exclusão definitiva", async () => {
    const user = userEvent.setup();
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    const button = screen.getByRole("button", { name: "Agendar exclusão definitiva" });
    expect(button).toBeDisabled();
    await user.type(screen.getByLabelText(/digite o endereço da conta/i), "pablo-silva");
    expect(button).toBeEnabled();
    await user.click(button);
    expect(state.requestDeletion).toHaveBeenCalledWith({ accountSlug: "pablo-silva", confirmation: "pablo-silva" });
  });

  it("oferece recuperação quando a exclusão está agendada", async () => {
    const user = userEvent.setup();
    state.portfolio.data.account.status = "archived";
    state.portfolio.data.account.deletionRequestedAt = new Date("2030-01-01T00:00:00.000Z");
    state.portfolio.data.account.deletionScheduledFor = new Date("2030-01-31T00:00:00.000Z");
    state.portfolio.data.isOperational = false;
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    await user.click(screen.getByRole("button", { name: "Cancelar encerramento" }));
    expect(state.cancelDeletion).toHaveBeenCalledWith({ accountSlug: "pablo-silva" });
  });
});
