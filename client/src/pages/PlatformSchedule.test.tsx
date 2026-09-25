import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  snapshot: { data: { health: [], trends: [], scheduleSummary: { upcoming: 1, overdue: 0, failed: 1 }, schedule: [{ content: { id: 41, title: "Guia com falha", type: "guide", scheduledFor: new Date("2030-01-02T12:00:00.000Z"), taskUid: "task-41", lastAttemptAt: new Date("2030-01-02T12:05:00.000Z"), failureCount: 1, lastError: "Falha de banco" }, account: { id: 4, slug: "conta-um", name: "Conta Um" }, publication: { id: 9, slug: "revista", name: "Revista" }, state: "failed" }] }, isLoading: false },
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { platform: { operationsSnapshot: { useQuery: () => state.snapshot } } } }));

import PlatformSchedule from "./PlatformSchedule";

describe("PlatformSchedule", () => {
  beforeEach(() => { window.history.pushState({}, "", "/admin/schedule"); });
  it("mostra falhas de agenda no contexto da conta e abre o detalhe administrativo", async () => {
    const user = userEvent.setup();
    render(<PlatformSchedule />);
    expect(screen.getByRole("heading", { name: /publicações programadas/i })).toBeInTheDocument();
    expect(screen.getByText("Guia com falha")).toBeInTheDocument();
    expect(screen.getByText("Falha de banco")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /ver conta/i }));
    expect(window.location.pathname).toBe("/admin/accounts/conta-um");
  });
});
