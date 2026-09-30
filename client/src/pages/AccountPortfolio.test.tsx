import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  login: vi.fn(),
  invalidate: vi.fn(),
  create: vi.fn(),
  publications: {
    data: [
      { publication: { id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito." }, role: "owner" as const },
      { publication: { id: 30001, slug: "o-cafe-que-te-dei", name: "O café que te dei", description: "Caderno de campo." }, role: "owner" as const },
    ],
    isLoading: false,
  },
  accounts: { data: [{ account: { id: 1, slug: "pablo-silva", name: "Pablo Silva" }, role: "owner" as const }], isLoading: false },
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
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { mine: { invalidate: state.invalidate } } }),
    publications: {
      mine: { useQuery: () => state.publications },
      create: { useMutation: () => ({ mutate: state.create, isPending: false }) },
    },
    accounts: { mine: { useQuery: () => state.accounts } },
  },
}));

import AccountPortfolio from "./AccountPortfolio";

describe("AccountPortfolio", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.auth.loading = false;
    state.auth.isAuthenticated = true;
    state.auth.user = { role: "admin" };
    window.history.pushState({}, "", "/admin");
  });

  it("apresenta as publicações da conta e abre o workspace da escolhida", async () => {
    const user = userEvent.setup();
    render(<AccountPortfolio />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Uma conta\.\s*Muitas publicações\./);
    expect(screen.getByText("Tutoriais de IA")).toBeInTheDocument();
    const cafeCard = screen.getByRole("heading", { name: "O café que te dei" }).closest("article");
    expect(cafeCard).not.toBeNull();

    await user.click(within(cafeCard as HTMLElement).getByRole("button", { name: /administrar publicação/i }));
    expect(window.location.pathname).toBe("/pablo-silva/o-cafe-que-te-dei/admin");
  });

  it("redireciona para login sem consultar nem expor o portfólio quando não há sessão", () => {
    state.auth.isAuthenticated = false;
    state.auth.user = null;
    render(<AccountPortfolio />);

    expect(state.login).toHaveBeenCalledWith("/admin");
    expect(screen.queryByRole("button", { name: /administrar publicação/i })).not.toBeInTheDocument();
  });
});
