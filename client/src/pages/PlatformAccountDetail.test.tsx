import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  detail: {
    data: {
      account: { id: 1, slug: "pablo-silva", name: "Pablo Silva", status: "active" as "active" | "suspended" | "archived" },
      license: { plan: "studio", status: "trial" as const, publicationLimit: 10, seatLimit: 3 },
      publications: [{ id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA" }],
      members: [{ member: { role: "owner" }, user: { id: 7, name: "Pablo Silva", email: "pablo@example.com" } }],
      auditEvents: [{ event: { id: 4, summary: "Licença atualizada.", createdAt: new Date("2030-01-02T12:00:00.000Z") }, actor: { name: "Pablo Silva", email: "pablo@example.com" } }],
    },
    isLoading: false,
  },
  updateStatus: vi.fn(),
  deletePermanently: vi.fn(),
  impersonate: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ accounts: { getBySlug: { invalidate: state.invalidate } }, platform: { accounts: { invalidate: state.invalidate } }, auth: { me: { invalidate: state.invalidate } } }),
    accounts: {
      getBySlug: { useQuery: () => state.detail },
      updateStatus: { useMutation: () => ({ mutate: state.updateStatus, isPending: false }) },
      deletePermanently: { useMutation: () => ({ mutate: state.deletePermanently, isPending: false }) },
      impersonate: { useMutation: (options?: { onSuccess?: (result: { accountSlug: string }, input: { accountSlug: string }) => void }) => ({ mutate: (payload: { accountSlug: string }) => { state.impersonate(payload); options?.onSuccess?.({ accountSlug: payload.accountSlug }, payload); }, isPending: false }) },
    },
  },
}));

import PlatformAccountDetail from "./PlatformAccountDetail";

describe("PlatformAccountDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.detail.data.account.status = "active";
    window.history.pushState({}, "", "/admin/accounts/pablo-silva");
  });

  it("separa o detalhe administrativo da experiência da proprietária", async () => {
    const user = userEvent.setup();
    render(<PlatformAccountDetail />);

    expect(screen.getByRole("heading", { name: "Pablo Silva" })).toBeInTheDocument();
    expect(screen.getByText("pablo@example.com")).toBeInTheDocument();
    expect(screen.getByText(/studio · em avaliação/i)).toBeInTheDocument();
    expect(screen.getByText("/pablo-silva/tutoriais-de-ia")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /abrir conta/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /ver site/i }));
    expect(window.location.pathname).toBe("/pablo-silva/tutoriais-de-ia");
  });

  it("permite ajustar o status somente a partir do detalhe da conta", async () => {
    const user = userEvent.setup();
    render(<PlatformAccountDetail />);

    await user.selectOptions(screen.getByLabelText("Status da conta"), "suspended");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(state.updateStatus).toHaveBeenCalledWith({ accountSlug: "pablo-silva", status: "suspended" });
  });

  it("exige o slug exato para excluir definitivamente a conta", async () => {
    const user = userEvent.setup();
    render(<PlatformAccountDetail />);

    const button = screen.getByRole("button", { name: "Excluir definitivamente" });
    expect(button).toBeDisabled();
    await user.type(screen.getByLabelText(/confirmar a exclusão/i), "pablo-silva");
    expect(button).toBeEnabled();
    await user.click(button);
    expect(state.deletePermanently).toHaveBeenCalledWith({ accountSlug: "pablo-silva", confirmation: "pablo-silva" });
  });

  it("abre o acesso de suporte e navega para o painel da conta", async () => {
    const user = userEvent.setup();
    render(<PlatformAccountDetail />);

    await user.click(screen.getByRole("button", { name: /acessar conta/i }));
    expect(state.impersonate).toHaveBeenCalledWith({ accountSlug: "pablo-silva" });
    expect(window.location.pathname).toBe("/pablo-silva/admin");
  });

  it("bloqueia o acesso de suporte para conta arquivada", async () => {
    const user = userEvent.setup();
    state.detail.data.account.status = "archived";
    render(<PlatformAccountDetail />);

    const button = screen.getByRole("button", { name: /acessar conta/i });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(state.impersonate).not.toHaveBeenCalled();
  });
});
