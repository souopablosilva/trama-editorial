import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { isAuthenticated: true },
  checkout: vi.fn(),
  portal: vi.fn(),
  publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false },
  offers: { data: [{ id: 5, publicationId: 30001, level: "pro", name: "Círculo Pro", summary: "Leituras aprofundadas para quem quer acompanhar o caderno.", priceLabel: "R$ 19/mês", stripePriceId: "price_test", benefits: ["Ensaios exclusivos", "Biblioteca expandida"], status: "published" }], isLoading: false },
  subscription: { data: null as any, isLoading: false },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: {
  getBySlug: { useQuery: () => mocks.publication },
  accessOffers: { useQuery: () => mocks.offers },
  billingStatus: { useQuery: () => ({ data: { checkoutConfigured: true, webhookConfigured: true, mode: "test" } }) },
  readerSubscription: { useQuery: () => mocks.subscription },
  createCheckoutSession: { useMutation: () => ({ mutate: mocks.checkout, isPending: false, error: null }) },
  createBillingPortalSession: { useMutation: () => ({ mutate: mocks.portal, isPending: false, error: null }) },
} } }));

import PublicationOffers from "./PublicationOffers";

describe("PublicationOffers", () => {
  beforeEach(() => { mocks.checkout.mockReset(); mocks.portal.mockReset(); mocks.subscription = { data: null, isLoading: false }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/pro"); });

  it("exibe os benefícios e inicia o Checkout contextual", () => {
    render(<PublicationOffers />);
    expect(screen.getByText("Círculo Pro")).toBeInTheDocument();
    expect(screen.getByText("Ensaios exclusivos")).toBeInTheDocument();
    expect(screen.getByText("Modo de teste")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /assinar/i }));
    expect(mocks.checkout).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", offerId: 5, returnPath: "/account/o-cafe-que-te-dei/pro" });
  });

  it("abre o portal para uma assinatura existente", () => {
    mocks.subscription = { data: { id: 9, status: "active" }, isLoading: false };
    render(<PublicationOffers />);
    fireEvent.click(screen.getByRole("button", { name: /gerenciar assinatura/i }));
    expect(mocks.portal).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", returnPath: "/account/o-cafe-que-te-dei/pro" });
  });
});
