import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const publication = { id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito." };
const auth = { loading: false, isAuthenticated: true, user: { role: "admin" } as { role: string } | null };

vi.mock("@/lib/trpc", () => ({
  trpc: {
    publications: {
      getBySlug: { useQuery: () => ({ data: publication, isLoading: false }) },
      adminContent: { useQuery: () => ({ data: Array.from({ length: 203 }, (_, id) => ({ id })) }) },
      tags: { useQuery: () => ({ data: Array.from({ length: 433 }, (_, id) => ({ id })) }) },
      adminLearningPaths: { useQuery: () => ({ data: [] }) },
      adminAudience: { useQuery: () => ({ data: { subscribers: [], teamLeads: [] } }) },
    },
  },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));

import { PublicationWorkspace } from "./PublicationManager";

describe("PublicationWorkspace", () => {
  beforeEach(() => {
    auth.loading = false;
    auth.isAuthenticated = true;
    auth.user = { role: "admin" };
    window.history.pushState({}, "", "/p/tutoriais-de-ia/admin");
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
});
