function integerEnvironment(name: string, fallback: number) {
  const parsed = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  appUrl: process.env.APP_URL ?? "",
  superAdminEmail: process.env.SUPERADMIN_EMAIL?.trim().toLowerCase() ?? "",
  superAdminName: process.env.SUPERADMIN_NAME?.trim() ?? "Administradora do Trama",
  superAdminPassword: process.env.SUPERADMIN_PASSWORD ?? "",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  resendFromEmail: process.env.RESEND_FROM_EMAIL?.trim() ?? "",
  resendTestMode: process.env.RESEND_TEST_MODE === "true",
  resendTestRecipientEmail: process.env.RESEND_TEST_RECIPIENT_EMAIL?.trim().toLowerCase() ?? "",
  resendWebhookSecret: process.env.RESEND_WEBHOOK_SECRET ?? "",
  newsletterUnsubscribeSecret: process.env.NEWSLETTER_UNSUBSCRIBE_SECRET ?? "",
  newsletterDeliveryBatchSize: Math.min(100, Math.max(1, integerEnvironment("NEWSLETTER_DELIVERY_BATCH_SIZE", 20))),
  newsletterDeliveryMaxAttempts: Math.min(10, Math.max(1, integerEnvironment("NEWSLETTER_DELIVERY_MAX_ATTEMPTS", 3))),
  newsletterDeliveryLeaseMs: Math.min(60 * 60 * 1000, Math.max(60 * 1000, integerEnvironment("NEWSLETTER_DELIVERY_LEASE_MS", 900000))),
  newsletterSendIntervalMs: Math.min(5000, Math.max(0, integerEnvironment("NEWSLETTER_SEND_INTERVAL_MS", 600))),
  turnstileSiteKey: process.env.TURNSTILE_SITE_KEY?.trim() ?? "",
  turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY ?? "",
  turnstileExpectedHostname: process.env.TURNSTILE_EXPECTED_HOSTNAME?.trim().toLowerCase() ?? "",
  storageS3Endpoint: process.env.STORAGE_S3_ENDPOINT?.trim() ?? "",
  storageS3Bucket: process.env.STORAGE_S3_BUCKET?.trim() ?? "",
  storageS3AccessKeyId: process.env.STORAGE_S3_ACCESS_KEY_ID?.trim() ?? "",
  storageS3SecretAccessKey: process.env.STORAGE_S3_SECRET_ACCESS_KEY ?? "",
  storageS3Region: process.env.STORAGE_S3_REGION?.trim() || "auto",
  storageS3ForcePathStyle: process.env.STORAGE_S3_FORCE_PATH_STYLE === "true",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
};
