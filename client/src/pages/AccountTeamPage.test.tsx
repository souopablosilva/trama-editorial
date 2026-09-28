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
  assignMember: vi.fn(),
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ accounts: { getBySlug: { invalidate: state.invalidate } } }),
    accounts: {
      getBySlug: { useQuery: () => ({ data: state.portfolio, isLoading: false }) },
      assignMemberRole: { useMutation: () => ({ mutate: state.assignMember, isPending: false }) },
    },
  },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));

import AccountTeamPage from "./AccountTeamPage";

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

describe("AccountTeamPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.auth.isAuthenticated = true;
    state.auth.user = { id: 7, role: "user", name: "Pablo Silva", email: "pablo@example.com" };
    state.portfolio = { ...basePortfolio };
    window.history.pushState({}, "", "/pablo-silva/admin/team");
  });

  it("adiciona pessoa à equipe da conta", async () => {
    const user = userEvent.setup();
    render(<AccountTeamPage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    await user.type(main.getByPlaceholderText("pessoa@empresa.com"), "editora@example.com");
    await user.selectOptions(main.getByRole("combobox"), "admin");
    await user.click(main.getByRole("button", { name: "Adicionar" }));

    expect(state.assignMember).toHaveBeenCalledWith({ accountSlug: "pablo-silva", email: "editora@example.com", role: "admin" });
  });

  it("bloqueia adição quando o limite de assentos é atingido", () => {
    state.portfolio = {
      ...basePortfolio,
      license: { plan: "free", status: "active", publicationLimit: 1, seatLimit: 1 },
    };
    render(<AccountTeamPage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    expect(main.getByRole("button", { name: "Limite atingido" })).toBeDisabled();
    expect(main.getByText(/plano Grátis permite uma pessoa proprietária/i)).toBeInTheDocument();
  });

  it("exibe somente a lista para quem não gerencia a equipe", () => {
    state.portfolio = { ...basePortfolio, role: "member" };
    render(<AccountTeamPage accountSlug="pablo-silva" />);
    const main = within(screen.getByRole("main"));

    expect(main.queryByPlaceholderText("pessoa@empresa.com")).not.toBeInTheDocument();
    expect(main.getByText("pablo@example.com")).toBeInTheDocument();
  });
});
