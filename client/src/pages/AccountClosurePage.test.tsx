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
  requestDeletion: vi.fn(),
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ accounts: { getBySlug: { invalidate: state.invalidate } } }),
    accounts: {
      getBySlug: { useQuery: () => ({ data: state.portfolio, isLoading: false }) },
      requestDeletion: { useMutation: () => ({ mutate: state.requestDeletion, isPending: false }) },
    },
  },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));

import AccountClosurePage from "./AccountClosurePage";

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

describe("AccountClosurePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.auth.isAuthenticated = true;
    state.portfolio = { ...basePortfolio };
    window.history.pushState({}, "", "/pablo-silva/admin/closure");
  });

  it("agenda o encerramento somente com a confirmação do endereço da conta", async () => {
    const user = userEvent.setup();
    render(<AccountClosurePage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));
    const button = main.getByRole("button", { name: /Agendar exclusão definitiva/i });

    expect(button).toBeDisabled();
    await user.type(main.getByRole("textbox"), "outro-slug");
    expect(button).toBeDisabled();
    await user.clear(main.getByRole("textbox"));
    await user.type(main.getByRole("textbox"), "pablo-silva");
    await user.click(button);

    expect(state.requestDeletion).toHaveBeenCalledWith({ accountSlug: "pablo-silva", confirmation: "pablo-silva" });
  });

  it("explica que só a proprietária agenda o encerramento", () => {
    state.portfolio = { ...basePortfolio, role: "member" };
    render(<AccountClosurePage accountSlug="pablo-silva" />);

    expect(screen.getByText("Somente a pessoa proprietária pode agendar o encerramento desta conta.")).toBeInTheDocument();
  });
});
