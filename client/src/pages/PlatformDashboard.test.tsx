import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null },
  accounts: {
    data: [
      { account: { id: 1, slug: "pablo-silva", name: "Pablo Silva", status: "active" }, license: { plan: "studio", status: "trial", publicationLimit: 10 }, publicationCount: 2, memberCount: 1 },
      { account: { id: 2, slug: "cafe-editorial", name: "Café Editorial", status: "suspended" }, license: { plan: "starter", status: "suspended", publicationLimit: 1 }, publicationCount: 1, memberCount: 1 },
    ],
    isLoading: false,
  },
  audit: {
    data: [{ event: { id: 2, action: "license.update", summary: "Licença atualizada.", createdAt: new Date("2030-01-02T12:00:00.000Z") }, account: { id: 1, slug: "pablo-silva", name: "Pablo Silva" }, actor: { name: "Pablo Silva", email: "pablo@example.com" } }],
    isLoading: false,
  },
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => state.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { platform: { accounts: { useQuery: () => state.accounts }, auditEvents: { useQuery: () => state.audit } } } }));

import PlatformDashboard from "./PlatformDashboard";

describe("PlatformDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, "", "/admin");
  });

  it("resume indicadores reais da plataforma e mantém contas em uma área dedicada", async () => {
    const user = userEvent.setup();
    render(<PlatformDashboard />);

    expect(screen.getByRole("heading", { name: /visão geral da plataforma/i })).toBeInTheDocument();
    expect(screen.getByText("2 conta(s) provisionada(s)")).toBeInTheDocument();
    expect(screen.getByText(/27% da capacidade contratada/i)).toBeInTheDocument();
    expect(screen.getByText("Café Editorial")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /gerir contas/i }));
    expect(window.location.pathname).toBe("/admin/contas");
  });

  it("encaminha um sinal de atenção para o detalhe operacional da conta", async () => {
    const user = userEvent.setup();
    render(<PlatformDashboard />);

    await user.click(screen.getByRole("button", { name: /café editorial/i }));
    expect(window.location.pathname).toBe("/admin/contas/cafe-editorial");
  });
});
