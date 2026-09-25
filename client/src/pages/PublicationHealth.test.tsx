import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: { user: { role: "admin" }, loading: false, isAuthenticated: true }, publication: { data: { id: 30001, name: "O café que te dei" } }, health: { data: { status: "attention", content: { total: 4, published: 2, drafts: 1, scheduled: 1 }, audience: { activeSubscribers: 18, campaignDrafts: 2, pendingDeliveries: 5 }, lastAuditAt: null, alerts: [{ level: "attention", code: "pending_newsletter_delivery", title: "5 destinatário(s) aguardando campanha", detail: "A fila está preparada." }] }, isLoading: false } }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getBySlug: { useQuery: () => mocks.publication }, healthSummary: { useQuery: () => mocks.health } } } }));

import PublicationHealth from "./PublicationHealth";

describe("PublicationHealth", () => {
  beforeEach(() => { mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/health"); });

  it("renderiza apenas os sinais operacionais da publicação selecionada", () => {
    render(<PublicationHealth />);
    expect(screen.getByRole("heading", { name: "O café que te dei" })).toBeInTheDocument();
    expect(screen.getByText("18")).toBeInTheDocument();
    expect(screen.getByText("5 destinatário(s) aguardando campanha")).toBeInTheDocument();
  });
});
