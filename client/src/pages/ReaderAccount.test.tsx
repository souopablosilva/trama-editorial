import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  auth: { isAuthenticated: true, loading: false },
  publication: { data: { id: 30001, name: "O café que te dei" } },
  library: { data: [{ library: { status: "reading" }, content: { id: 8, publicationId: 30001 } }, { library: { status: "completed" }, content: { id: 11, publicationId: 30001 } }] },
  preferences: { data: { subscriber: { email: "leitora@exemplo.com" }, preferences: [{ topic: "Cafés", frequency: "weekly" }] } },
  access: { data: { level: "pro", status: "active", source: "beta", expiresAt: null } },
}));

vi.mock("@/const", () => ({ startLogin: mocks.login }));
vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: (options?: { redirectOnUnauthenticated?: boolean }) => {
    if (options?.redirectOnUnauthenticated && !mocks.auth.loading && !mocks.auth.isAuthenticated) {
      mocks.login(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    }
    return mocks.auth;
  },
}));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: {
  getBySlug: { useQuery: () => mocks.publication },
  library: { useQuery: () => mocks.library },
  readerNewsletterPreferences: { useQuery: () => mocks.preferences },
  readerAccess: { useQuery: () => mocks.access },
} } }));

import ReaderAccount from "./ReaderAccount";

describe("ReaderAccount", () => {
  beforeEach(() => { mocks.login.mockReset(); mocks.auth = { isAuthenticated: true, loading: false }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/account"); });
  afterEach(cleanup);

  it("reúne somente os dados privados da publicação resolvida pela rota", () => {
    render(<ReaderAccount />);
    expect(screen.getByRole("heading", { name: "O café que te dei" })).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Acesso Pro ativo")).toBeInTheDocument();
    expect(screen.getByText(/1 interesse configurado/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /abrir biblioteca/i }));
    expect(window.location.pathname).toBe("/account/o-cafe-que-te-dei/library");
  });

  it("redireciona para login retornando à conta da publicação correta", () => {
    mocks.auth = { isAuthenticated: false, loading: false };
    render(<ReaderAccount />);
    expect(mocks.login).toHaveBeenCalledWith("/account/o-cafe-que-te-dei/account");
    expect(screen.queryByRole("heading", { name: "O café que te dei" })).not.toBeInTheDocument();
  });
});
