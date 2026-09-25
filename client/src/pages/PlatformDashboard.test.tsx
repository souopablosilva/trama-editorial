import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  snapshot: {
    data: {
      trends: [{ date: "2030-01-01", accounts: 1, publications: 2, members: 1 }, { date: "2030-01-02", accounts: 0, publications: 1, members: 1 }],
      health: [
        { account: { id: 1, slug: "pablo-silva", name: "Pablo Silva", status: "active" }, license: { plan: "studio", publicationLimit: 10 }, publicationCount: 2, memberCount: 1, health: "healthy", signals: [] },
        { account: { id: 2, slug: "cafe-editorial", name: "Café Editorial", status: "suspended" }, license: { plan: "starter", publicationLimit: 1 }, publicationCount: 1, memberCount: 1, health: "critical", signals: [{ level: "critical", label: "Conta suspensa" }] },
      ],
      scheduleSummary: { upcoming: 2, overdue: 1, failed: 1 },
      schedule: [],
    },
    isLoading: false,
  },
  audit: { data: [{ event: { id: 2, action: "license.update", summary: "Licença atualizada.", createdAt: new Date("2030-01-02T12:00:00.000Z") }, account: { id: 1, slug: "pablo-silva", name: "Pablo Silva" }, actor: { name: "Pablo Silva", email: "pablo@example.com" } }], isLoading: false },
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { platform: { operationsSnapshot: { useQuery: () => state.snapshot }, auditEvents: { useQuery: () => state.audit } } } }));

import PlatformDashboard from "./PlatformDashboard";

describe("PlatformDashboard", () => {
  beforeEach(() => { vi.clearAllMocks(); window.history.pushState({}, "", "/admin"); });

  it("resume tendência, saúde e agenda sem entrar no portfólio da proprietária", async () => {
    const user = userEvent.setup();
    render(<PlatformDashboard />);
    expect(screen.getByRole("heading", { name: /visão geral da plataforma/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /novos movimentos/i })).toBeInTheDocument();
    expect(screen.getByText("Café Editorial")).toBeInTheDocument();
    expect(screen.getByText("atrasadas")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /ver agenda e ocorrências/i }));
    expect(window.location.pathname).toBe("/admin/schedule");
  });
});
