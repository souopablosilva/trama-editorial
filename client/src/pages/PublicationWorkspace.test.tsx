import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PLAN_DEFINITIONS } from "@shared/plans";

const publication = { id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito." };
const auth = { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null };

vi.mock("@/lib/trpc", () => ({
  trpc: {
    auth: { resendEmailVerification: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) } },
    publications: {
      getBySlug: { useQuery: () => ({ data: publication, isLoading: false }) },
      planAccess: { useQuery: () => ({ data: { plan: "studio", emailVerified: true, capabilities: { scheduling: true, team: true, templates: true, newsletter: true, customDomain: true, customTheme: true, advancedAnalytics: true, proAccess: true, integrations: true, portability: true, advancedOperations: true, editorialGovernance: true } } }) },
      adminContent: { useQuery: () => ({ data: Array.from({ length: 203 }, (_, id) => ({ id })) }) },
      tags: { useQuery: () => ({ data: Array.from({ length: 433 }, (_, id) => ({ id })) }) },
      adminLearningPaths: { useQuery: () => ({ data: [] }) },
      adminAudience: { useQuery: () => ({ data: { subscribers: [], teamLeads: [] } }) },
    },
  },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));

import { PublicationWorkspace, WorkspaceSidebar } from "./PublicationManager";

describe("PublicationWorkspace", () => {
  beforeEach(() => {
    auth.loading = false;
    auth.isAuthenticated = true;
    auth.user = { role: "admin" };
    window.history.pushState({}, "", "/account/tutoriais-de-ia/admin");
  });

  it("resolve a rota-base da publicação e exibe somente seus contadores", () => {
    render(<PublicationWorkspace />);

    expect(screen.getAllByText("Tutoriais de IA").length).toBeGreaterThan(0);
    expect(screen.getByText("Itens editoriais")).toBeInTheDocument();
    expect(screen.getByText("203")).toBeInTheDocument();
    expect(screen.getByText("Tags")).toBeInTheDocument();
    expect(screen.getByText("433")).toBeInTheDocument();
    expect(screen.queryByText("O café que te dei")).not.toBeInTheDocument();
  });

  it("não consulta ou apresenta contadores administrativos sem sessão", () => {
    auth.isAuthenticated = false;
    auth.user = null;
    render(<PublicationWorkspace />);

    expect(screen.getByRole("heading", { name: "Entre para administrar suas publicações." })).toBeInTheDocument();
    expect(screen.queryByText("Itens editoriais")).not.toBeInTheDocument();
  });

  it("direciona cada item da barra lateral para a rota administrativa da publicação", async () => {
    const user = userEvent.setup();
    render(<WorkspaceSidebar publication={publication} />);
    const expectedRoutes = [
      ["Novo conteúdo", "/account/tutoriais-de-ia/admin/editor"],
      ["Ver publicação", "/account/tutoriais-de-ia"],
      ["Visão geral", "/account/tutoriais-de-ia/admin"],
      ["Conteúdo", "/account/tutoriais-de-ia/admin/content"],
      ["Agenda", "/account/tutoriais-de-ia/admin/schedule"],
      ["Trilhas", "/account/tutoriais-de-ia/admin/paths"],
      ["Templates", "/account/tutoriais-de-ia/admin/templates"],
      ["Analytics", "/account/tutoriais-de-ia/admin/analytics"],
      ["Audiência", "/account/tutoriais-de-ia/admin/audience"],
      ["Saúde", "/account/tutoriais-de-ia/admin/health"],
      ["Equipe", "/account/tutoriais-de-ia/admin/team"],
      ["Acesso Pro", "/account/tutoriais-de-ia/admin/access"],
      ["Integrações", "/account/tutoriais-de-ia/admin/integrations"],
      ["Configurações", "/account/tutoriais-de-ia/admin/settings"],
    ];

    for (const [label, destination] of expectedRoutes) {
      await user.click(screen.getByRole("button", { name: label }));
      expect(window.location.pathname).toBe(destination);
    }
  });

  it("mantém recursos avançados visíveis e marcados como bloqueados no Grátis", () => {
    render(<WorkspaceSidebar publication={publication} capabilities={PLAN_DEFINITIONS.free.capabilities} />);

    expect(screen.getByRole("button", { name: "Agenda" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Templates" })).toBeInTheDocument();
    expect(screen.getAllByTitle("Bloqueado no Grátis").length).toBeGreaterThan(0);
  });
});
