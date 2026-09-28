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
  portfolio: null as any,
  invalidate: vi.fn(),
  updateLicense: vi.fn(),
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ accounts: { getBySlug: { invalidate: state.invalidate } } }),
    accounts: {
      getBySlug: { useQuery: () => ({ data: state.portfolio, isLoading: false }) },
      updateLicense: { useMutation: () => ({ mutate: state.updateLicense, isPending: false }) },
    },
  },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));

import AccountLicensePage from "./AccountLicensePage";

const basePortfolio = {
  account: { id: 14, name: "Pablo Silva", slug: "pablo-silva", status: "active", deletionScheduledFor: null },
  role: "owner",
  license: { plan: "studio", status: "active", publicationLimit: 3, seatLimit: 4 },
  publications: [],
  members: [{ member: { id: 1, role: "owner" }, user: { id: 7, name: "Pablo Silva", email: "pablo@example.com" } }],
  auditEvents: [],
  isOperational: true,
  operationalBlock: null,
};

describe("AccountLicensePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.auth.isAuthenticated = true;
    state.auth.user = { id: 7, role: "user", name: "Pablo Silva", email: "pablo@example.com" };
    state.portfolio = { ...basePortfolio };
    window.history.pushState({}, "", "/pablo-silva/admin/license");
  });

  it("salva a licença para a operação da plataforma", async () => {
    const user = userEvent.setup();
    state.auth.user = { id: 7, role: "admin", name: "Operação", email: "admin@trama.test" };
    render(<AccountLicensePage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    await user.click(main.getByRole("button", { name: /Salvar licença/i }));

    expect(state.updateLicense).toHaveBeenCalledWith({
      accountSlug: "pablo-silva",
      license: { plan: "studio", status: "active", publicationLimit: 3, seatLimit: 4, currentPeriodEndsAt: null },
    });
  });

  it("apresenta a licença somente leitura para a proprietária", () => {
    render(<AccountLicensePage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    expect(main.queryByRole("button", { name: /Salvar licença/i })).not.toBeInTheDocument();
    expect(main.getByText("Somente a operação do Trama altera plano, estado e limites.")).toBeInTheDocument();
  });
});
