import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: { isAuthenticated: false, loading: false }, login: vi.fn(), save: vi.fn(), track: vi.fn(), invalidate: vi.fn() }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/const", () => ({ startLogin: mocks.login }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ publications: { library: { invalidate: mocks.invalidate } } }), publications: { saveToLibrary: { useMutation: (options: { onSuccess: () => void }) => ({ mutate: (payload: unknown) => { mocks.save(payload); options.onSuccess(); }, isPending: false }) }, trackContentEvent: { useMutation: () => ({ mutate: mocks.track }) } } } }));

import SaveToLibraryButton from "./SaveToLibraryButton";

describe("SaveToLibraryButton", () => {
  beforeEach(() => {
    mocks.auth = { isAuthenticated: false, loading: false };
    mocks.login.mockReset();
    mocks.save.mockReset();
    mocks.track.mockReset();
  });

  it("exige login antes de salvar", () => {
    render(<SaveToLibraryButton publicationSlug="tutoriais-de-ia" contentId={61} />);
    fireEvent.click(screen.getByRole("button", { name: "Entrar para salvar" }));
    expect(mocks.login).toHaveBeenCalledWith(window.location.pathname);
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("salva o conteúdo no slug contextual quando o leitor está autenticado", () => {
    mocks.auth = { isAuthenticated: true, loading: false };
    render(<SaveToLibraryButton publicationSlug="tutoriais-de-ia" contentId={61} />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar na biblioteca" }));
    expect(mocks.save).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", contentId: 61 });
    expect(mocks.track).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", contentId: 61, eventType: "library_save" });
  });
});
