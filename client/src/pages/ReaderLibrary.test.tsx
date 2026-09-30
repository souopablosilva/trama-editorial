import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: { isAuthenticated: false, loading: false }, login: vi.fn(), library: { data: [] as any[], isLoading: false }, updateStatus: vi.fn(), invalidate: vi.fn(), publication: { data: { id: 1, name: "Tutoriais de IA" }, isLoading: false }, route: { matched: true, params: { accountSlug: "trama-inicial", publicationSlug: "tutoriais-de-ia" } as { accountSlug: string; publicationSlug: string } } }));
vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: (options?: { redirectOnUnauthenticated?: boolean }) => {
    if (options?.redirectOnUnauthenticated && !mocks.auth.loading && !mocks.auth.isAuthenticated) {
      mocks.login(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    }
    return mocks.auth;
  },
}));
vi.mock("@/const", () => ({ startLogin: mocks.login }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ publications: { library: { invalidate: mocks.invalidate } } }), publications: { getBySlug: { useQuery: () => mocks.publication }, library: { useQuery: () => mocks.library }, updateLibraryStatus: { useMutation: () => ({ mutate: mocks.updateStatus, isPending: false }) } } } }));
vi.mock("wouter", () => ({ useLocation: () => ["/trama-inicial/tutoriais-de-ia/library", vi.fn()], useRoute: () => [mocks.route.matched, mocks.route.params] }));

import ReaderLibrary from "./ReaderLibrary";

describe("ReaderLibrary", () => {
  beforeEach(() => {
    mocks.auth = { isAuthenticated: false, loading: false };
    mocks.library = { data: [], isLoading: false };
    mocks.login.mockReset();
    mocks.updateStatus.mockReset();
    mocks.route = { matched: true, params: { accountSlug: "trama-inicial", publicationSlug: "tutoriais-de-ia" } };
    window.history.pushState({}, "", "/trama-inicial/tutoriais-de-ia/library");
  });

  it("encaminha leitor anônimo para login sem consultar itens de outro blog", () => {
    render(<ReaderLibrary />);
    expect(mocks.login).toHaveBeenCalledWith("/trama-inicial/tutoriais-de-ia/library");
    expect(screen.queryByText("Guia salvo")).not.toBeInTheDocument();
  });

  it("mostra somente os itens retornados pela biblioteca contextual e atualiza o estado no escopo correto", () => {
    mocks.auth = { isAuthenticated: true, loading: false };
    mocks.library = { isLoading: false, data: [{ library: { id: 8, status: "saved" }, content: { id: 21, type: "guide", title: "Guia salvo", slug: "guia-salvo", summary: "Acervo do blog atual" } }] };
    render(<ReaderLibrary />);
    expect(screen.getByText("Guia salvo")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo de outro blog")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Estado de leitura de Guia salvo"), { target: { value: "reading" } });
    expect(mocks.updateStatus).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", contentId: 21, status: "reading" });
  });

  it("usa a publicação da rota contextual para biblioteca, login e atualização de leitura", () => {
    mocks.auth = { isAuthenticated: true, loading: false };
    mocks.route = { matched: true, params: { accountSlug: "account", publicationSlug: "o-cafe-que-te-dei" } };
    mocks.publication = { data: { id: 30001, name: "O café que te dei" }, isLoading: false };
    mocks.library = { isLoading: false, data: [{ library: { id: 9, status: "saved" }, content: { id: 31, type: "news", title: "Caderno de café", slug: "caderno-de-cafe", summary: "Acervo do Café" } }] };
    render(<ReaderLibrary />);
    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Estado de leitura de Caderno de café"), { target: { value: "completed" } });
    expect(mocks.updateStatus).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", contentId: 31, status: "completed" });
  });
});
