import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { user: { role: "admin" }, loading: false, isAuthenticated: true },
  grant: vi.fn(), saveOffer: vi.fn(), invalidate: vi.fn(),
  publication: { data: { id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei" }, isLoading: false },
  entitlements: { data: [{ entitlement: { id: 5, userId: 33, level: "pro", status: "active", source: "beta", expiresAt: null }, user: { id: 33, name: "Leitora beta", email: "leitora@cafe.example" } }], isLoading: false },
  offers: { data: [], isLoading: false },
  subscriptions: { data: [{ subscription: { id: 9, providerSubscriptionId: "sub_test", status: "active", currentPeriodEnd: null }, user: { id: 33, name: "Leitora beta", email: "leitora@cafe.example" }, offer: { id: 7, name: "Círculo Pro", level: "pro" } }], isLoading: false },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ publications: { readerEntitlements: { invalidate: mocks.invalidate }, adminAccessOffers: { invalidate: mocks.invalidate } } }), publications: {
  getBySlug: { useQuery: () => mocks.publication }, readerEntitlements: { useQuery: () => mocks.entitlements }, adminAccessOffers: { useQuery: () => mocks.offers }, paymentSubscriptions: { useQuery: () => mocks.subscriptions },
  setReaderEntitlement: { useMutation: () => ({ mutate: mocks.grant, isPending: false, error: null }) }, upsertAccessOffer: { useMutation: () => ({ mutate: mocks.saveOffer, isPending: false, error: null }) },
} } }));

import PublicationAccess from "./PublicationAccess";

describe("PublicationAccess", () => {
  beforeEach(() => { mocks.grant.mockReset(); mocks.saveOffer.mockReset(); window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/access"); });

  it("lista e concede entitlements somente com o slug contextual", () => {
    render(<PublicationAccess />);
    expect(screen.getByText("Acesso e benefícios")).toBeInTheDocument();
    expect(screen.getAllByText("Leitora beta").length).toBeGreaterThan(0);
    expect(screen.getByText(/sub_test/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("ID do leitor"), { target: { value: "41" } });
    fireEvent.change(screen.getByLabelText("Nível de acesso"), { target: { value: "member" } });
    fireEvent.click(screen.getByRole("button", { name: /conceder/i }));
    expect(mocks.grant).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", entitlement: { userId: 41, level: "member", status: "active", source: "manual", expiresAt: null } });
  });

  it("salva uma oferta Stripe somente no contexto da publicação", () => {
    render(<PublicationAccess />);
    fireEvent.change(screen.getByLabelText("Nome da oferta"), { target: { value: "Círculo Pro" } });
    fireEvent.change(screen.getByLabelText("Resumo da oferta"), { target: { value: "Acesso a leituras aprofundadas e materiais avançados." } });
    fireEvent.change(screen.getByLabelText("Valor recorrente"), { target: { value: "19,90" } });
    fireEvent.change(screen.getByLabelText("Stripe Price ID"), { target: { value: "price_test" } });
    fireEvent.change(screen.getByLabelText("Benefícios da oferta"), { target: { value: "Guias avançados\nBiblioteca expandida" } });
    fireEvent.change(screen.getByLabelText("Visibilidade da oferta"), { target: { value: "published" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar oferta/i }));
    expect(mocks.saveOffer).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", offer: { level: "pro", name: "Círculo Pro", summary: "Acesso a leituras aprofundadas e materiais avançados.", priceLabel: undefined, currency: "brl", unitAmount: 1990, billingPeriod: "monthly", stripePriceId: "price_test", benefits: ["Guias avançados", "Biblioteca expandida"], status: "published" } });
  });
});
