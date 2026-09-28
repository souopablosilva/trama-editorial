import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ track: vi.fn(), login: vi.fn(), save: vi.fn(), content: { data: { id: 9, title: "O gesto de coar", slug: "o-gesto-de-coar", type: "news", category: "Cafés", summary: "Uma leitura.", duration: "5 min", body: "Conteúdo", richContent: "", tags: "IA aplicada", author: { id: 17, name: "Helena Café", role: "author" } }, isLoading: false, isSuccess: true }, preview: { data: undefined, isLoading: false } }));
vi.mock("@/lib/documentMeta", () => ({ useDocumentMeta: vi.fn() }));
vi.mock("@/const", () => ({ startLogin: mocks.login }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: false, loading: false }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ publications: { library: { invalidate: vi.fn() } } }), publications: {
  getBySlug: { useQuery: () => ({ data: { id: 30001, name: "O café que te dei", description: "Caderno de campo." }, isLoading: false }) },
  contentBySlug: { useQuery: () => mocks.content },
  contentAccessPreview: { useQuery: () => mocks.preview },
  relatedContent: { useQuery: () => ({ data: [{ id: 11, title: "A pausa", slug: "a-pausa", type: "guide", category: "Bastidores", summary: "Outra leitura." }] }) },
  trackContentEvent: { useMutation: () => ({ mutate: mocks.track }) },
  saveToLibrary: { useMutation: () => ({ mutate: mocks.save, isPending: false }) },
} } }));

import PublicationContentDetail from "./PublicationContentDetail";

describe("PublicationContentDetail", () => {
  beforeEach(() => { mocks.track.mockReset(); mocks.login.mockReset(); mocks.content = { data: { id: 9, title: "O gesto de coar", slug: "o-gesto-de-coar", type: "news", category: "Cafés", summary: "Uma leitura.", duration: "5 min", body: "Conteúdo", richContent: "", tags: "IA aplicada", author: { id: 17, name: "Helena Café", role: "author" } }, isLoading: false, isSuccess: true }; mocks.preview = { data: undefined, isLoading: false }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/content/o-gesto-de-coar"); });

  it("registra leitura e abertura de recomendação com o slug da publicação", () => {
    render(<PublicationContentDetail />);

    expect(mocks.track).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", contentId: 9, eventType: "view" }));
    fireEvent.click(screen.getByRole("button", { name: /a pausa/i }));
    expect(mocks.track).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", contentId: 11, eventType: "related_open" }));
    fireEvent.click(screen.getByRole("button", { name: "Ver arquivo de Helena Café" }));
    expect(window.location.pathname).toBe("/account/o-cafe-que-te-dei/author/17");
  });

  it("direciona as tags para o arquivo da mesma publicação", () => {
    render(<PublicationContentDetail />);
    fireEvent.click(screen.getByRole("button", { name: "#IA aplicada" }));
    expect(window.location.pathname).toBe("/account/o-cafe-que-te-dei/tags/ia-aplicada");
  });

  it("mostra gate contextual de conteúdo Pro sem renderizar o corpo restrito", () => {
    mocks.content = { data: undefined, isLoading: false, isSuccess: true } as unknown as typeof mocks.content;
    mocks.preview = { data: { title: "Caderno reservado", slug: "caderno-reservado", summary: "Uma leitura para assinantes.", accessLevel: "pro" }, isLoading: false } as unknown as typeof mocks.preview;
    window.history.pushState({}, "", "/account/o-cafe-que-te-dei/content/caderno-reservado");
    render(<PublicationContentDetail />);
    expect(screen.getByText("Conteúdo Pro")).toBeInTheDocument();
    expect(screen.getByText("Caderno reservado")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /entrar para acessar/i }));
    expect(mocks.login).toHaveBeenCalledWith("/account/o-cafe-que-te-dei/content/caderno-reservado");
    fireEvent.click(screen.getByRole("button", { name: /ver benefícios/i }));
    expect(window.location.pathname).toBe("/account/o-cafe-que-te-dei/pro");
  });
});
