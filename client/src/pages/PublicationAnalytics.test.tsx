import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { user: { role: "admin" }, loading: false, isAuthenticated: true },
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  analytics: { data: { totals: { views: 21, relatedOpens: 5, librarySaves: 3 }, topContent: [{ content: { id: 8, title: "O gesto de coar", type: "news", slug: "o-gesto-de-coar" }, views: 13, relatedOpens: 4, librarySaves: 2 }] }, isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getBySlug: { useQuery: () => mocks.publication }, editorialAnalytics: { useQuery: () => mocks.analytics } } } }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));

import PublicationAnalytics from "./PublicationAnalytics";

describe("PublicationAnalytics", () => {
  beforeEach(() => { mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true }; window.history.pushState({}, "", "/p/o-cafe-que-te-dei/admin/analytics"); });
  afterEach(cleanup);

  it("exibe somente o resumo e os conteúdos da publicação contextual", () => {
    render(<PublicationAnalytics />);

    expect(screen.getByRole("heading", { name: "O café que te dei" })).toBeInTheDocument();
    expect(screen.getByText("21")).toBeInTheDocument();
    expect(screen.getByText("O gesto de coar")).toBeInTheDocument();
    expect(screen.queryByText("Guia de automação externo")).not.toBeInTheDocument();
  });

  it("não consulta nem exibe dados administrativos sem sessão", () => {
    mocks.auth = { user: null, loading: false, isAuthenticated: false } as any;
    render(<PublicationAnalytics />);

    expect(screen.getByRole("heading", { name: /entre para ver o desempenho/i })).toBeInTheDocument();
    expect(screen.queryByText("O gesto de coar")).not.toBeInTheDocument();
  });
});
