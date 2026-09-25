import { beforeEach, describe, expect, it, vi } from "vitest";
import { ENV } from "./_core/env";

const stripeMocks = vi.hoisted(() => ({
  checkoutCreate: vi.fn(),
  portalCreate: vi.fn(),
  constructEvent: vi.fn(),
  retrieveSubscription: vi.fn(),
  cancelSubscription: vi.fn(),
}));
vi.mock("stripe", () => ({ default: vi.fn(() => ({ checkout: { sessions: { create: stripeMocks.checkoutCreate } }, billingPortal: { sessions: { create: stripeMocks.portalCreate } }, webhooks: { constructEvent: stripeMocks.constructEvent }, subscriptions: { retrieve: stripeMocks.retrieveSubscription, cancel: stripeMocks.cancelSubscription } })) }));

const dbMocks = vi.hoisted(() => ({
  getPublicationBySlug: vi.fn(),
  getPublicationAccessOffer: vi.fn(),
  getUserById: vi.fn(),
  getPublicationPaymentSubscription: vi.fn(),
  applyStripeSubscriptionState: vi.fn(),
  beginPaymentWebhookEvent: vi.fn(),
  completePaymentWebhookEvent: vi.fn(),
  failPaymentWebhookEvent: vi.fn(),
}));
vi.mock("./db", () => dbMocks);

import { cancelStripeSubscriptions, createStripeCheckoutSession, stripeWebhookHandler } from "./stripeBilling";

function response() {
  const res: any = { statusCode: 200, body: null };
  res.status = vi.fn((code: number) => { res.statusCode = code; return res; });
  res.json = vi.fn((body: unknown) => { res.body = body; return res; });
  return res;
}

describe("Stripe billing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ENV.stripeSecretKey = "sk_test_example";
    ENV.stripeWebhookSecret = "whsec_example";
    ENV.appUrl = "http://localhost:3000";
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 30, slug: "o-cafe" });
    dbMocks.getPublicationAccessOffer.mockResolvedValue({ id: 7, level: "pro", status: "published", stripePriceId: "price_test", name: "Círculo" });
    dbMocks.getUserById.mockResolvedValue({ id: 11, email: "reader@example.com", emailVerifiedAt: new Date() });
    dbMocks.getPublicationPaymentSubscription.mockResolvedValue(null);
    stripeMocks.checkoutCreate.mockResolvedValue({ url: "https://checkout.stripe.test/session" });
    stripeMocks.cancelSubscription.mockResolvedValue({ status: "canceled" });
  });

  it("cria Checkout hospedado somente para oferta publicada e leitora verificada", async () => {
    const result = await createStripeCheckoutSession({ publicationSlug: "o-cafe", offerId: 7, userId: 11, returnPath: "/account/o-cafe/pro" });
    expect(result).toEqual({ url: "https://checkout.stripe.test/session", mode: "test" });
    expect(stripeMocks.checkoutCreate).toHaveBeenCalledWith(expect.objectContaining({ mode: "subscription", line_items: [{ price: "price_test", quantity: 1 }], customer_email: "reader@example.com", subscription_data: { metadata: expect.objectContaining({ publicationId: "30", userId: "11", accessOfferId: "7", level: "pro" }) } }), expect.objectContaining({ idempotencyKey: expect.stringContaining("trama-checkout-30-11-7") }));
  });

  it("valida a assinatura, processa o evento e sincroniza o entitlement", async () => {
    const event = { id: "evt_1", type: "customer.subscription.updated", created: 1_750_000_000, data: { object: { id: "sub_1", object: "subscription", metadata: { publicationId: "30", userId: "11", accessOfferId: "7", level: "pro" }, status: "active", customer: "cus_1", cancel_at_period_end: false, items: { data: [{ current_period_end: 1_760_000_000, price: { id: "price_test" } }] } } } };
    stripeMocks.constructEvent.mockReturnValue(event);
    dbMocks.beginPaymentWebhookEvent.mockResolvedValue({ claimToken: "claim_1" });
    dbMocks.applyStripeSubscriptionState.mockResolvedValue({ applied: true, active: true });
    const req: any = { body: Buffer.from("{}"), header: vi.fn(() => "signature") };
    const res = response();
    await stripeWebhookHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(dbMocks.applyStripeSubscriptionState).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 30, userId: 11, accessOfferId: 7, providerSubscriptionId: "sub_1", providerCustomerId: "cus_1", status: "active" }));
    expect(dbMocks.completePaymentWebhookEvent).toHaveBeenCalledWith("evt_1", "claim_1");
  });

  it("recusa sincronização quando o preço cobrado diverge da oferta", async () => {
    stripeMocks.constructEvent.mockReturnValue({
      id: "evt_price",
      type: "customer.subscription.updated",
      created: 1_750_000_000,
      data: {
        object: {
          id: "sub_price",
          metadata: { publicationId: "30", userId: "11", accessOfferId: "7", level: "pro" },
          status: "active",
          customer: "cus_1",
          cancel_at_period_end: false,
          items: { data: [{ current_period_end: 1_760_000_000, price: { id: "price_other" } }] },
        },
      },
    });
    dbMocks.beginPaymentWebhookEvent.mockResolvedValue({ claimToken: "claim_price" });
    const res = response();
    await stripeWebhookHandler({ body: Buffer.from("{}"), header: vi.fn(() => "signature") } as any, res);
    expect(res.statusCode).toBe(500);
    expect(dbMocks.applyStripeSubscriptionState).not.toHaveBeenCalled();
    expect(dbMocks.failPaymentWebhookEvent).toHaveBeenCalledWith("evt_price", "claim_price", "O preço cobrado pela Stripe diverge da oferta vinculada no Trama.");
  });

  it("ignora replay idempotente já processado", async () => {
    stripeMocks.constructEvent.mockReturnValue({ id: "evt_dup", type: "customer.subscription.updated", created: 1, data: { object: { id: "sub_1" } } });
    dbMocks.beginPaymentWebhookEvent.mockResolvedValue(false);
    const res = response();
    await stripeWebhookHandler({ body: Buffer.from("{}"), header: vi.fn(() => "signature") } as any, res);
    expect(res.body).toEqual({ received: true, duplicate: true });
    expect(dbMocks.applyStripeSubscriptionState).not.toHaveBeenCalled();
  });

  it("deduplica e cancela assinaturas antes de apagar uma conta", async () => {
    await expect(cancelStripeSubscriptions(["sub_1", "sub_1", "sub_2"])).resolves.toEqual({ inspected: 2, canceled: 2, missing: 0 });
    expect(stripeMocks.cancelSubscription).toHaveBeenNthCalledWith(1, "sub_1", { prorate: false });
    expect(stripeMocks.cancelSubscription).toHaveBeenNthCalledWith(2, "sub_2", { prorate: false });
  });
});
