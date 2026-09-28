import { render, screen, within } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: {
    loading: false,
    isAuthenticated: true,
    user: { id: 7, role: "user", name: "Pablo Silva", email: "pablo@example.com" } as { role: string } | null,
    logout: vi.fn(),
  },
  portfolio: null as any,
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ accounts: { getBySlug: { invalidate: vi.fn() } } }),
    accounts: { getBySlug: { useQuery: () => ({ data: state.portfolio, isLoading: false }) } },
  },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));

import AccountAuditPage from "./AccountAuditPage";

const basePortfolio = {
  account: { id: 14, name: "Pablo Silva", slug: "pablo-silva", status: "active", deletionScheduledFor: null },
  role: "owner",
  license: { plan: "studio", status: "active", publicationLimit: 3, seatLimit: 4 },
  publications: [],
  members: [{ member: { id: 1, role: "owner" }, user: { id: 7, name: "Pablo Silva", email: "pablo@example.com" } }],
  auditEvents: [] as any[],
  isOperational: true,
  operationalBlock: null,
};

describe("AccountAuditPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.auth.isAuthenticated = true;
    state.portfolio = { ...basePortfolio };
    window.history.pushState({}, "", "/pablo-silva/admin/audit");
  });

  it("lista os eventos da trilha da conta", () => {
    state.portfolio = {
      ...basePortfolio,
      auditEvents: [
        { event: { id: 1, action: "account.license_update", summary: "Licença ajustada para Studio.", createdAt: "2030-01-01T12:00:00.000Z" }, actor: { id: 7, name: "Pablo Silva", email: "pablo@example.com" } },
      ],
    };
    render(<AccountAuditPage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    expect(main.getByText("Licença ajustada para Studio.")).toBeInTheDocument();
    expect(main.getByText("1 evento(s)")).toBeInTheDocument();
  });

  it("exibe estado vazio quando não há eventos", () => {
    render(<AccountAuditPage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    expect(main.getByText("Ainda não há operações registradas para esta conta.")).toBeInTheDocument();
  });
});
