import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  mutate: vi.fn(),
  pending: false,
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { platform: { createUser: { useMutation: () => ({ mutate: state.mutate, isPending: state.pending }) } } } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import PlatformTeam from "./PlatformTeam";

describe("PlatformTeam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.auth.user = { role: "admin" };
    window.history.pushState({}, "", "/admin/team");
  });

  it("cadastra suporte sem disparar ativação ou e-mail", async () => {
    const user = userEvent.setup();
    render(<PlatformTeam />);

    await user.type(screen.getByLabelText("Nome completo"), "Ana Souza");
    await user.type(screen.getByLabelText("E-mail profissional"), "ana@example.com");
    await user.click(screen.getByRole("radio", { name: /Suporte/i }));
    await user.click(screen.getByRole("button", { name: "Criar usuário" }));

    expect(state.mutate).toHaveBeenCalledWith({ name: "Ana Souza", email: "ana@example.com", role: "support" });
    expect(screen.getByText(/nenhum e-mail será enviado/i)).toBeInTheDocument();
  });
});
