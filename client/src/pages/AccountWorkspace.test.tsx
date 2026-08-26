import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "user" } as { role: string } | null },
  portfolio: { data: { account: { id: 1, slug: "pablo-silva", name: "Pablo Silva" }, role: "owner", publications: [{ id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito." }] }, isLoading: false },
  create: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ accounts: { getBySlug: { invalidate: state.invalidate } } }), accounts: { getBySlug: { useQuery: () => state.portfolio } }, publications: { create: { useMutation: () => ({ mutate: state.create, isPending: false }) } } } }));

import AccountWorkspace from "./AccountWorkspace";

describe("AccountWorkspace", () => {
  beforeEach(() => { vi.clearAllMocks(); state.auth.isAuthenticated = true; state.auth.user = { role: "user" }; window.history.pushState({}, "", "/pablo-silva"); });

  it("abre o workspace canônico da publicação escolhida", async () => {
    const user = userEvent.setup();
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    expect(screen.getByRole("heading", { name: "Pablo Silva" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /administrar/i }));
    expect(window.location.pathname).toBe("/pablo-silva/tutoriais-de-ia/admin");
  });

  it("cria publicação usando o slug da conta, sem vazar para outro portfólio", async () => {
    const user = userEvent.setup();
    render(<AccountWorkspace accountSlug="pablo-silva" />);
    await user.type(screen.getByLabelText("Nome"), "Produto em foco");
    await user.type(screen.getByLabelText("Descrição"), "Uma publicação para práticas de produto.");
    await user.click(screen.getByRole("button", { name: /criar publicação/i }));
    expect(state.create).toHaveBeenCalledWith({ accountSlug: "pablo-silva", publication: { name: "Produto em foco", slug: "produto-em-foco", description: "Uma publicação para práticas de produto." } });
  });
});
