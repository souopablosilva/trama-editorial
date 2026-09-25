import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { user: { role: "admin" }, loading: false, isAuthenticated: true },
  publication: { data: { id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei" }, isLoading: false },
  create: vi.fn(),
  revoke: vi.fn(),
  createWebhook: vi.fn(),
  rotateWebhook: vi.fn(),
  disableWebhook: vi.fn(),
  invalidate: vi.fn(),
  keys: { data: [{ id: 8, label: "Relatórios", keyPrefix: "trama_pk_abcd", status: "active", expiresAt: null }], isLoading: false },
  endpoints: { data: [{ id: 12, label: "Automação", url: "https://example.com/trama", subscribedEvents: ["content.created"], status: "active", lastDeliveryAt: null, lastFailureAt: null }], isLoading: false },
  deliveries: { data: [{ id: 40, eventType: "content.created", endpointLabel: "Automação", status: "delivered", attemptCount: 1, responseStatus: 204, errorMessage: null, createdAt: new Date("2026-09-25T08:00:00Z") }], isLoading: false },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: {
  useUtils: () => ({ publications: { apiKeys: { invalidate: mocks.invalidate }, webhookEndpoints: { invalidate: mocks.invalidate }, webhookDeliveries: { invalidate: mocks.invalidate } } }),
  publications: {
    getBySlug: { useQuery: () => mocks.publication },
    apiKeys: { useQuery: () => mocks.keys },
    webhookEndpoints: { useQuery: () => mocks.endpoints },
    webhookDeliveries: { useQuery: () => mocks.deliveries },
    createApiKey: { useMutation: () => ({ mutate: mocks.create, isPending: false }) },
    revokeApiKey: { useMutation: () => ({ mutate: mocks.revoke, isPending: false }) },
    createWebhookEndpoint: { useMutation: () => ({ mutate: mocks.createWebhook, isPending: false }) },
    rotateWebhookSecret: { useMutation: () => ({ mutate: mocks.rotateWebhook, isPending: false }) },
    disableWebhookEndpoint: { useMutation: () => ({ mutate: mocks.disableWebhook, isPending: false }) },
  },
} }));

import PublicationIntegrations from "./PublicationIntegrations";

describe("PublicationIntegrations", () => {
  beforeEach(() => {
    mocks.create.mockReset();
    mocks.revoke.mockReset();
    mocks.createWebhook.mockReset();
    mocks.rotateWebhook.mockReset();
    mocks.disableWebhook.mockReset();
    window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/integrations");
  });

  it("cria e revoga chaves somente com o slug da publicação selecionada", () => {
    render(<PublicationIntegrations />);
    expect(screen.getByText("Integrações contextuais")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Rótulo da chave"), { target: { value: "Automação" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar chave" }));
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", label: "Automação" }));
    expect(screen.getByText("trama_pk_abcd… · Ativa")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Revogar" }));
    expect(mocks.revoke).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", keyId: 8 });
    expect(screen.queryByText(/secretHash/)).not.toBeInTheDocument();
  });

  it("cria, rotaciona e desativa um webhook no contexto da publicação", () => {
    render(<PublicationIntegrations />);
    fireEvent.change(screen.getByLabelText("Rótulo do webhook"), { target: { value: "Editorial" } });
    fireEvent.change(screen.getByLabelText("URL do endpoint"), { target: { value: "https://example.com/webhooks/trama" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar webhook" }));
    expect(mocks.createWebhook).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "o-cafe-que-te-dei", label: "Editorial", url: "https://example.com/webhooks/trama", subscribedEvents: ["content.created", "content.updated", "content.archived"] }));
    fireEvent.click(screen.getByRole("button", { name: "Rotacionar segredo" }));
    expect(mocks.rotateWebhook).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", endpointId: 12 });
    fireEvent.click(screen.getByRole("button", { name: "Desativar" }));
    expect(mocks.disableWebhook).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", endpointId: 12 });
    expect(screen.getByText("content.created")).toBeInTheDocument();
    expect(screen.getByText("204")).toBeInTheDocument();
  });
});
