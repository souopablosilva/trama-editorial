import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  auth: { user: { role: "admin" }, loading: false, isAuthenticated: true },
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  analytics: { data: { totals: { views: 21, relatedOpens: 5, librarySaves: 3 }, funnel: { viewEvents: 21, relatedOpenEvents: 5, librarySaveEvents: 3, actionEvents: 8, actionRate: 0.381, librarySaveRate: 0.143 }, topContent: [{ content: { id: 8, title: "O gesto de coar", type: "news", slug: "o-gesto-de-coar" }, views: 13, relatedOpens: 4, librarySaves: 2, actionCount: 6, actionRate: 0.462, librarySaveRate: 0.154 }], pathMetrics: [{ path: { id: 4, title: "Rituais de café", slug: "rituais-de-cafe", status: "published" }, contentCount: 2, views: 17, relatedOpens: 4, librarySaves: 3, actionCount: 7, actionRate: 0.412 }] }, isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getBySlug: { useQuery: () => mocks.publication }, editorialAnalytics: { useQuery: () => mocks.analytics } } } }));
vi.mock("@/const", () => ({ startLogin: mocks.login }));
vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: (options?: { redirectOnUnauthenticated?: boolean }) => {
    if (options?.redirectOnUnauthenticated && !mocks.auth.loading && !mocks.auth.isAuthenticated) {
      mocks.login(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    }
    return mocks.auth;
  },
}));

import PublicationAnalytics from "./PublicationAnalytics";

describe("PublicationAnalytics", () => {
  beforeEach(() => { mocks.login.mockReset(); mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/analytics"); });
  afterEach(cleanup);

  it("exibe somente o resumo e os conteúdos da publicação contextual", () => {
    render(<PublicationAnalytics />);

    expect(screen.getByRole("heading", { name: "O café que te dei" })).toBeInTheDocument();
    expect(screen.getAllByText("21")).not.toHaveLength(0);
    expect(screen.getByText("Da leitura à intenção.")).toBeInTheDocument();
    expect(screen.getByText("38.1% de ações por leitura")).toBeInTheDocument();
    expect(screen.getByText("O gesto de coar")).toBeInTheDocument();
    expect(screen.getByText("46.2% ação")).toBeInTheDocument();
    expect(screen.getByText("Desempenho por trilha")).toBeInTheDocument();
    expect(screen.getByText("Rituais de café")).toBeInTheDocument();
    expect(screen.getByText("41.2% ação")).toBeInTheDocument();
    expect(screen.queryByText("Guia de automação externo")).not.toBeInTheDocument();
  });

  it("redireciona para login e não consulta dados administrativos sem sessão", () => {
    mocks.auth = { user: null, loading: false, isAuthenticated: false } as any;
    render(<PublicationAnalytics />);

    expect(mocks.login).toHaveBeenCalledWith("/account/o-cafe-que-te-dei/admin/analytics");
    expect(screen.queryByText("O gesto de coar")).not.toBeInTheDocument();
  });
});
