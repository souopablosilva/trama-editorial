import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  snapshot: { data: { health: [{ account: { id: 7, slug: "cliente-em-atencao", name: "Cliente em atenção", status: "active" }, license: { plan: "studio", publicationLimit: 2, seatLimit: 3 }, publicationCount: 2, memberCount: 1, pendingInvitations: 1, schedule: { upcoming: 0, overdue: 1, failed: 0 }, health: "attention", signals: [{ level: "attention", label: "Limite de publicações atingido" }, { level: "attention", label: "1 publicação(ões) atrasada(s)" }] }], trends: [], schedule: [], scheduleSummary: { upcoming: 0, overdue: 1, failed: 0 } }, isLoading: false },
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { platform: { operationsSnapshot: { useQuery: () => state.snapshot } } } }));

import PlatformHealth from "./PlatformHealth";

describe("PlatformHealth", () => {
  beforeEach(() => { window.history.pushState({}, "", "/admin/health"); });
  it("expõe sinais operacionais por conta e encaminha somente ao detalhe administrativo", async () => {
    const user = userEvent.setup();
    render(<PlatformHealth />);
    expect(screen.getByRole("heading", { name: /contas que pedem atenção/i })).toBeInTheDocument();
    expect(screen.getByText("Limite de publicações atingido")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /ver conta/i }));
    expect(window.location.pathname).toBe("/admin/accounts/cliente-em-atencao");
  });
});
