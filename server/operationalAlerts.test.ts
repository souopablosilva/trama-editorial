import { beforeEach, describe, expect, it, vi } from "vitest";
import { ENV } from "./_core/env";

const dbMocks = vi.hoisted(() => ({ claimOperationalAlertDelivery: vi.fn(), recordOperationalAlertFailure: vi.fn(), recordOperationalAlertSuccess: vi.fn() }));
vi.mock("./db", () => dbMocks);
import { notifyOperationalAlert } from "./operationalAlerts";

describe("operational alerts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    dbMocks.claimOperationalAlertDelivery.mockReset();
    dbMocks.recordOperationalAlertFailure.mockReset();
    dbMocks.recordOperationalAlertSuccess.mockReset();
    ENV.operationalAlertWebhookUrl = "https://alerts.example.com/trama";
    ENV.operationalAlertWebhookSecret = "segredo-operacional-com-mais-de-32-caracteres";
    ENV.appUrl = "https://trama.example.com";
  });

  it("envia o formato compatível com Alertmanager sem dados pessoais", async () => {
    dbMocks.claimOperationalAlertDelivery.mockResolvedValue({ claimToken: "claim_1", incidentStartedAt: new Date("2026-09-25T08:00:00.000Z") });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 202 }));
    const result = await notifyOperationalAlert({ alertType: "newsletter_delivery_failed", firing: true, severity: "critical", summary: "Falha", description: "2 entregas falharam.", context: { failed: 2 } });
    expect(result).toEqual({ configured: true, sent: true });
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body).toMatchObject({ version: "4", status: "firing", commonLabels: { service: "trama-editorial", alertname: "newsletter_delivery_failed", severity: "critical" }, alerts: [{ startsAt: "2026-09-25T08:00:00.000Z" }] });
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({ authorization: expect.stringMatching(/^Bearer /) });
    expect(dbMocks.recordOperationalAlertSuccess).toHaveBeenCalledWith(expect.any(String), "claim_1");
  });

  it("não envia novamente quando o estado persistente deduplica o alerta", async () => {
    dbMocks.claimOperationalAlertDelivery.mockResolvedValue(false);
    const fetchMock = vi.spyOn(globalThis, "fetch");
    expect(await notifyOperationalAlert({ alertType: "worker_failed", firing: true, severity: "warning", summary: "Falha", description: "Falha" })).toEqual({ configured: true, sent: false, deduplicated: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("registra falha de entrega para permitir retry posterior", async () => {
    dbMocks.claimOperationalAlertDelivery.mockResolvedValue({ claimToken: "claim_retry", incidentStartedAt: new Date("2026-09-25T08:00:00.000Z") });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 503 }));
    const result = await notifyOperationalAlert({ alertType: "worker_failed", firing: true, severity: "warning", summary: "Falha", description: "Falha" });
    expect(result.sent).toBe(false);
    expect(dbMocks.recordOperationalAlertFailure).toHaveBeenCalledWith(expect.any(String), "claim_retry", "Endpoint respondeu HTTP 503.");
  });
});
