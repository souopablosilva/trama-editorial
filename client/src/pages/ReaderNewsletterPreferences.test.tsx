import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { user: { id: 7, email: "leitora@cafe.example" }, loading: false, isAuthenticated: true },
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  preferences: { data: { subscriber: { id: 9, email: "leitora@cafe.example", status: "active", consentedAt: new Date() }, preferences: [{ topic: "ensaios", frequency: "weekly" }] }, isLoading: false },
  save: vi.fn(),
}));

vi.mock("@/lib/trpc", () => ({ trpc: { publications: {
  getBySlug: { useQuery: () => mocks.publication },
  readerNewsletterPreferences: { useQuery: () => mocks.preferences },
  replaceReaderNewsletterPreferences: { useMutation: () => ({ mutate: mocks.save, isPending: false }) },
} } }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));

import ReaderNewsletterPreferences from "./ReaderNewsletterPreferences";

describe("ReaderNewsletterPreferences", () => {
  beforeEach(() => { mocks.auth = { user: { id: 7, email: "leitora@cafe.example" }, loading: false, isAuthenticated: true }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/preferences"); });
  afterEach(cleanup);

  it("salva interesses somente no slug da publicação atual", () => {
    render(<ReaderNewsletterPreferences />);
    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    expect(screen.getByText(/ensaios · semanal/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Novo interesse"), { target: { value: "poesia" } });
    fireEvent.click(screen.getByRole("button", { name: /adicionar/i }));
    fireEvent.click(screen.getByRole("button", { name: /salvar preferências/i }));
    expect(mocks.save).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", preferences: [{ topic: "ensaios", frequency: "weekly" }, { topic: "poesia", frequency: "weekly" }] });
  });

  it("mostra que não há assinatura quando a conta não pertence à audiência do blog", () => {
    mocks.preferences = { data: { subscriber: null, preferences: [] }, isLoading: false } as unknown as typeof mocks.preferences;
    render(<ReaderNewsletterPreferences />);
    expect(screen.getByText(/você ainda não está inscrito/i)).toBeInTheDocument();
  });
});
