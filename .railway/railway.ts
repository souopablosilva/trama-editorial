import {
  bucket,
  defineRailway,
  fn,
  github,
  group,
  mysql,
  project,
  service,
} from "railway/iac";

export default defineRailway(ctx => {
  const database = mysql("trama-mysql");
  const media = bucket("trama-media", { region: "iad" });

  const runtimeEnv = {
    NODE_ENV: "production",
    DATABASE_URL: database.env.MYSQL_URL,
    APP_URL: ctx.shared.APP_URL,
    JWT_SECRET: ctx.shared.JWT_SECRET,
    SUPERADMIN_EMAIL: ctx.shared.SUPERADMIN_EMAIL,
    SUPERADMIN_NAME: ctx.shared.SUPERADMIN_NAME,
    SUPERADMIN_PASSWORD: ctx.shared.SUPERADMIN_PASSWORD,
    RESEND_API_KEY: ctx.shared.RESEND_API_KEY,
    RESEND_FROM_EMAIL: ctx.shared.RESEND_FROM_EMAIL,
    RESEND_TEST_MODE: ctx.shared.RESEND_TEST_MODE,
    RESEND_TEST_RECIPIENT_EMAIL: ctx.shared.RESEND_TEST_RECIPIENT_EMAIL,
    RESEND_WEBHOOK_SECRET: ctx.shared.RESEND_WEBHOOK_SECRET,
    NEWSLETTER_UNSUBSCRIBE_SECRET: ctx.shared.NEWSLETTER_UNSUBSCRIBE_SECRET,
    NEWSLETTER_DELIVERY_BATCH_SIZE: ctx.shared.NEWSLETTER_DELIVERY_BATCH_SIZE,
    NEWSLETTER_DELIVERY_MAX_ATTEMPTS: ctx.shared.NEWSLETTER_DELIVERY_MAX_ATTEMPTS,
    NEWSLETTER_DELIVERY_LEASE_MS: ctx.shared.NEWSLETTER_DELIVERY_LEASE_MS,
    NEWSLETTER_SEND_INTERVAL_MS: ctx.shared.NEWSLETTER_SEND_INTERVAL_MS,
    PUBLICATION_WEBHOOK_SECRET: ctx.shared.PUBLICATION_WEBHOOK_SECRET,
    PUBLICATION_WEBHOOK_BATCH_SIZE: ctx.shared.PUBLICATION_WEBHOOK_BATCH_SIZE,
    PUBLICATION_WEBHOOK_MAX_ATTEMPTS: ctx.shared.PUBLICATION_WEBHOOK_MAX_ATTEMPTS,
    PUBLICATION_WEBHOOK_TIMEOUT_MS: ctx.shared.PUBLICATION_WEBHOOK_TIMEOUT_MS,
    PUBLICATION_WEBHOOK_LEASE_MS: ctx.shared.PUBLICATION_WEBHOOK_LEASE_MS,
    TURNSTILE_SITE_KEY: ctx.shared.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: ctx.shared.TURNSTILE_SECRET_KEY,
    TURNSTILE_EXPECTED_HOSTNAME: ctx.shared.TURNSTILE_EXPECTED_HOSTNAME,
    STRIPE_SECRET_KEY: ctx.shared.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: ctx.shared.STRIPE_WEBHOOK_SECRET,
    OPERATIONAL_ALERT_WEBHOOK_URL: ctx.shared.OPERATIONAL_ALERT_WEBHOOK_URL,
    OPERATIONAL_ALERT_WEBHOOK_SECRET: ctx.shared.OPERATIONAL_ALERT_WEBHOOK_SECRET,
    STORAGE_S3_ENDPOINT: media.env.ENDPOINT,
    STORAGE_S3_BUCKET: media.env.BUCKET,
    STORAGE_S3_ACCESS_KEY_ID: media.env.ACCESS_KEY_ID,
    STORAGE_S3_SECRET_ACCESS_KEY: media.env.SECRET_ACCESS_KEY,
    STORAGE_S3_REGION: media.env.REGION,
  };

  const web = service("trama-web", {
    source: github("souopablosilva/trama-editorial", { branch: "main" }),
    build: "pnpm build",
    preDeploy: "pnpm drizzle-kit migrate",
    start: "pnpm start",
    healthcheck: "/health",
    healthcheckTimeout: 30,
    env: runtimeEnv,
  });

  const scheduler = fn("trama-scheduler", {
    source: github("souopablosilva/trama-editorial", { branch: "main" }),
    build: "pnpm build",
    start: "node dist/cron.js",
    deploy: { cronSchedule: "*/5 * * * *", restartPolicyType: "NEVER" },
    env: runtimeEnv,
  });

  return project("trama-editorial", {
    resources: [group("Trama Editorial", [database, media, web, scheduler])],
  });
});
