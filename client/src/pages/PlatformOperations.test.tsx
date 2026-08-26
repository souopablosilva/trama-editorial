import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  accounts: { data: [{ account: { id: 1, slug: "pablo-silva", name: "Pablo Silva", status: "active" }, license: { plan: "studio", status: "trial", publicationLimit: 10 }, owner: { name: "Pablo Silva" }, publicationCount: 2, memberCount: 3 }], isLoading: false },
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { platform: { accounts: { useQuery: () => state.accounts } } } }));

import PlatformOperations from "./PlatformOperations";

describe("PlatformOperations", () => {
  beforeEach(() => { vi.clearAllMocks(); state.auth.isAuthenticated = true; state.auth.user = { role: "admin" }; window.history.pushState({}, "", "/admin"); });

  it("lista contas, licença e abre o portfólio contextual da cliente", async () => {
    const user = userEvent.setup();
    render(<PlatformOperations />);
    expect(screen.getByRole("heading", { name: /operação da plataforma/i })).toBeInTheDocument();
    expect(screen.getByText("Pablo Silva")).toBeInTheDocument();
    expect(screen.getByText(/studio · em avaliação/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /abrir conta/i }));
    expect(window.location.pathname).toBe("/pablo-silva");
  });

  it("bloqueia a visão global para uma pessoa sem papel de plataforma", () => {
    state.auth.user = { role: "user" };
    render(<PlatformOperations />);
    expect(screen.getByRole("heading", { name: /entre para operar a plataforma/i })).toBeInTheDocument();
  });
});
