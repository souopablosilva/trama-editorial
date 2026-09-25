import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: { user: { role: "admin" }, loading: false, isAuthenticated: true }, publication: { data: { id: 30001, name: "O café que te dei" } }, report: { data: { periodStart: "2030-01-01T00:00:00.000Z", totals: { subscribers: 21, activeSubscribers: 18, newSubscribersLast30Days: 4, consentedSubscribers: 17, unsubscribedSubscribers: 3 }, interests: [{ topic: "Café e literatura", count: 7 }], segments: [{ id: 2, name: "Leitores do fim de semana", memberCount: 5 }], campaigns: { total: 2, byStatus: [{ status: "sent", count: 1 }, { status: "sending", count: 1 }], recipientsPrepared: 8, pendingDeliveries: 2, acceptedDeliveries: 6, deliveredDeliveries: 5, failedDeliveries: 0, skippedDeliveries: 0, acceptedRecipients: 6, deliveredRecipients: 5, uniqueOpenedRecipients: 3, openEvents: 5, uniqueClickedRecipients: 2, clickEvents: 3, uniqueOpenRate: 0.6, uniqueClickRate: 0.4 } }, isLoading: false } }));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getBySlug: { useQuery: () => mocks.publication }, audienceReport: { useQuery: () => mocks.report } } } }));

import PublicationAudienceReport from "./PublicationAudienceReport";

describe("PublicationAudienceReport", () => {
  beforeEach(() => { mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true }; window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/audience/report"); });

  it("renderiza somente os indicadores da publicação selecionada", () => {
    render(<PublicationAudienceReport />);
    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    expect(screen.getByText("Café e literatura")).toBeInTheDocument();
    expect(screen.getByText("Leitores do fim de semana")).toBeInTheDocument();
    expect(screen.getByText("18")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText(/5 confirmadas pela Resend/i)).toBeInTheDocument();
    expect(screen.getByText("Aberturas estimadas")).toBeInTheDocument();
    expect(screen.getByText(/60%.*5 eventos no total/i)).toBeInTheDocument();
    expect(screen.getByText("Cliques únicos")).toBeInTheDocument();
    expect(screen.getByText(/40%.*3 eventos no total/i)).toBeInTheDocument();
  });
});
