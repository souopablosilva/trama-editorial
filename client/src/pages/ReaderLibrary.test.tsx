import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: { isAuthenticated: false, loading: false }, login: vi.fn(), library: { data: [] as any[], isLoading: false }, updateStatus: vi.fn(), invalidate: vi.fn() }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/const", () => ({ startLogin: mocks.login }));
vi.mock("@/components/PublicHeader", () => ({ default: () => <div>Menu público</div> }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ publications: { library: { invalidate: mocks.invalidate } } }), publications: { library: { useQuery: () => mocks.library }, updateLibraryStatus: { useMutation: () => ({ mutate: mocks.updateStatus, isPending: false }) } } } }));
vi.mock("wouter", () => ({ useLocation: () => ["/tutoriaisdeia/biblioteca", vi.fn()] }));

import ReaderLibrary from "./ReaderLibrary";

describe("ReaderLibrary", () => {
  beforeEach(() => {
    mocks.auth = { isAuthenticated: false, loading: false };
    mocks.library = { data: [], isLoading: false };
    mocks.login.mockReset();
    mocks.updateStatus.mockReset();
  });

  it("encaminha leitor anônimo para login sem consultar itens de outro blog", () => {
    render(<ReaderLibrary />);
    fireEvent.click(screen.getByRole("button", { name: "Entrar para salvar conteúdos" }));
    expect(mocks.login).toHaveBeenCalledWith("/tutoriaisdeia/biblioteca");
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
});
