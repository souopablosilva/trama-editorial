import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { checkDatabaseHealth, ensureLocalSuperAdmin, ensureOCafePublicationForConfiguredOwner, getPublicationBySlug, getPublicationTagArchive, listPublicationDiscoverableContent } from "../db";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { ENV } from "./env";
import { hashPassword } from "../localAuth";
import { resendWebhookHandler } from "../resendWebhook";
import { newsletterUnsubscribeAction, newsletterUnsubscribePage } from "../newsletterUnsubscribe";
import { publicationContentApiHandler, publicationContentDetailApiHandler } from "../publicationApi";
import { stripeWebhookHandler } from "../stripeBilling";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function bootstrapManagedPublications() {
  await ensureOCafePublicationForConfiguredOwner();
}

async function bootstrapLocalSuperAdmin() {
  if (!ENV.superAdminEmail || !ENV.superAdminPassword) {
    console.warn("[auth] SUPERADMIN_EMAIL e SUPERADMIN_PASSWORD não estão configurados; o primeiro acesso local ainda não foi provisionado.");
    return;
  }
  await ensureLocalSuperAdmin({
    email: ENV.superAdminEmail,
    name: ENV.superAdminName,
    passwordHash: await hashPassword(ENV.superAdminPassword),
  });
}

function warnIncompleteSecurityConfiguration() {
  if (Boolean(ENV.turnstileSiteKey) !== Boolean(ENV.turnstileSecretKey)) {
    console.warn("[security] TURNSTILE_SITE_KEY e TURNSTILE_SECRET_KEY devem ser configuradas juntas; o desafio público permanecerá indisponível.");
  }
  if (ENV.resendApiKey && ENV.newsletterUnsubscribeSecret.length < 32) {
    console.warn("[newsletter] NEWSLETTER_UNSUBSCRIBE_SECRET deve ter pelo menos 32 caracteres; o worker de campanhas permanecerá desabilitado.");
  }
  if (Boolean(ENV.stripeSecretKey) !== Boolean(ENV.stripeWebhookSecret)) {
    console.warn("[billing] STRIPE_SECRET_KEY e STRIPE_WEBHOOK_SECRET devem ser configuradas juntas antes de testar assinaturas completas.");
  }
  if (Boolean(ENV.operationalAlertWebhookUrl) !== Boolean(ENV.operationalAlertWebhookSecret)) {
    console.warn("[monitoring] OPERATIONAL_ALERT_WEBHOOK_URL e OPERATIONAL_ALERT_WEBHOOK_SECRET devem ser configuradas juntas.");
  }
}

function escapeXml(value: string | null | undefined) {
  return (value ?? "").replace(/[<>&'\"]/g, character => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", "\"": "&quot;" })[character] ?? character);
}

function originForRequest(req: express.Request) {
  const forwardedProtocol = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return `${forwardedProtocol || req.protocol}://${req.get("host")}`;
}

async function startServer() {
  warnIncompleteSecurityConfiguration();
  try {
    await bootstrapManagedPublications();
    await bootstrapLocalSuperAdmin();
  } catch (error) {
    console.error("[bootstrap] Managed publication or local admin bootstrap failed", error);
  }
  const app = express();
  app.set("trust proxy", 1);
  app.use((_req, res, next) => {
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });
  const server = createServer(app);
  app.post("/api/webhooks/resend", express.raw({ type: "application/json", limit: "256kb" }), resendWebhookHandler);
  app.post("/api/webhooks/stripe", express.raw({ type: "application/json", limit: "512kb" }), stripeWebhookHandler);
  app.post("/unsubscribe", express.urlencoded({ extended: false, limit: "8kb" }), newsletterUnsubscribeAction);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  app.get("/health/live", (_req, res) => res.status(200).json({ ok: true }));
  app.get("/health", async (_req, res) => {
    const database = await checkDatabaseHealth();
    const ok = database.ok;
    return res.status(ok ? 200 : 503).json({ ok, database: ok ? "ready" : "unavailable", checkedAt: new Date().toISOString() });
  });
  app.get("/api/v1/publications/:publicationSlug/content", publicationContentApiHandler);
  app.get("/api/v1/publications/:publicationSlug/content/:contentSlug", publicationContentDetailApiHandler);
  app.get("/unsubscribe", newsletterUnsubscribePage);
  app.get("/:accountSlug/:publicationSlug/sitemap.xml", async (req, res) => {
    const accountSlug = req.params.accountSlug;
    const publication = await getPublicationBySlug(`${accountSlug}--${req.params.publicationSlug}`);
    if (!publication) return res.status(404).type("text/plain").send("Publicação não encontrada.");
    const origin = originForRequest(req);
    const items = await listPublicationDiscoverableContent(publication.id);
    const urls = [`<url><loc>${escapeXml(`${origin}/${accountSlug}/${publication.slug}`)}</loc></url>`, `<url><loc>${escapeXml(`${origin}/${accountSlug}/${publication.slug}/archive`)}</loc></url>`, ...items.map(item => `<url><loc>${escapeXml(`${origin}/${accountSlug}/${publication.slug}/content/${item.slug}`)}</loc>${item.updatedAt ? `<lastmod>${item.updatedAt.toISOString()}</lastmod>` : ""}</url>`)];
    return res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`);
  });
  app.get("/:accountSlug/:publicationSlug/feed.xml", async (req, res) => {
    const accountSlug = req.params.accountSlug;
    const publication = await getPublicationBySlug(`${accountSlug}--${req.params.publicationSlug}`);
    if (!publication) return res.status(404).type("text/plain").send("Publicação não encontrada.");
    const origin = originForRequest(req);
    const channelUrl = `${origin}/${accountSlug}/${publication.slug}`;
    const items = await listPublicationDiscoverableContent(publication.id);
    const entries = items.map(item => {
      const link = `${channelUrl}/content/${item.slug}`;
      return `<item><title>${escapeXml(item.seoTitle || item.title)}</title><link>${escapeXml(link)}</link><guid isPermaLink="true">${escapeXml(link)}</guid><description>${escapeXml(item.seoDescription || item.summary)}</description>${item.publishedAt ? `<pubDate>${item.publishedAt.toUTCString()}</pubDate>` : ""}</item>`;
    });
    return res.type("application/rss+xml").send(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(publication.name)}</title><link>${escapeXml(channelUrl)}</link><description>${escapeXml(publication.description)}</description><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${entries.join("")}</channel></rss>`);
  });
  app.get("/:accountSlug/:publicationSlug/tags/:tagSlug/feed.xml", async (req, res) => {
    const accountSlug = req.params.accountSlug;
    const publication = await getPublicationBySlug(`${accountSlug}--${req.params.publicationSlug}`);
    if (!publication) return res.status(404).type("text/plain").send("Publicação não encontrada.");
    const archive = await getPublicationTagArchive(publication.id, req.params.tagSlug);
    if (!archive) return res.status(404).type("text/plain").send("Tag não encontrada.");
    const origin = originForRequest(req);
    const channelUrl = `${origin}/${accountSlug}/${publication.slug}/tags/${archive.tag.slug}`;
    const entries = archive.content.map(item => {
      const link = `${origin}/${accountSlug}/${publication.slug}/content/${item.slug}`;
      return `<item><title>${escapeXml(item.seoTitle || item.title)}</title><link>${escapeXml(link)}</link><guid isPermaLink="true">${escapeXml(link)}</guid><description>${escapeXml(item.seoDescription || item.summary)}</description>${item.publishedAt ? `<pubDate>${item.publishedAt.toUTCString()}</pubDate>` : ""}</item>`;
    });
    return res.type("application/rss+xml").send(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(`${publication.name} · ${archive.tag.name}`)}</title><link>${escapeXml(channelUrl)}</link><description>${escapeXml(`Conteúdos de ${archive.tag.name} em ${publication.name}.`)}</description><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${entries.join("")}</channel></rss>`);
  });
  app.get("/:accountSlug/:publicationSlug/atom.xml", async (req, res) => {
    const accountSlug = req.params.accountSlug;
    const publication = await getPublicationBySlug(`${accountSlug}--${req.params.publicationSlug}`);
    if (!publication) return res.status(404).type("text/plain").send("Publicação não encontrada.");
    const origin = originForRequest(req);
    const feedUrl = `${origin}/${accountSlug}/${publication.slug}/atom.xml`;
    const channelUrl = `${origin}/${accountSlug}/${publication.slug}`;
    const items = await listPublicationDiscoverableContent(publication.id);
    const entries = items.map(item => {
      const link = `${channelUrl}/content/${item.slug}`;
      const updated = (item.updatedAt || item.publishedAt || item.createdAt).toISOString();
      return `<entry><title>${escapeXml(item.seoTitle || item.title)}</title><id>${escapeXml(link)}</id><link href="${escapeXml(link)}"/><updated>${updated}</updated><summary>${escapeXml(item.seoDescription || item.summary)}</summary></entry>`;
    });
    return res.type("application/atom+xml").send(`<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>${escapeXml(publication.name)}</title><id>${escapeXml(channelUrl)}</id><link href="${escapeXml(feedUrl)}" rel="self"/><link href="${escapeXml(channelUrl)}"/><updated>${(items[0]?.updatedAt || publication.updatedAt).toISOString()}</updated><subtitle>${escapeXml(publication.description)}</subtitle>${entries.join("")}</feed>`);
  });
  app.get("/:accountSlug/:publicationSlug/tags/:tagSlug/atom.xml", async (req, res) => {
    const accountSlug = req.params.accountSlug;
    const publication = await getPublicationBySlug(`${accountSlug}--${req.params.publicationSlug}`);
    if (!publication) return res.status(404).type("text/plain").send("Publicação não encontrada.");
    const archive = await getPublicationTagArchive(publication.id, req.params.tagSlug);
    if (!archive) return res.status(404).type("text/plain").send("Tag não encontrada.");
    const origin = originForRequest(req);
    const channelUrl = `${origin}/${accountSlug}/${publication.slug}/tags/${archive.tag.slug}`;
    const feedUrl = `${channelUrl}/atom.xml`;
    const entries = archive.content.map(item => {
      const link = `${origin}/${accountSlug}/${publication.slug}/content/${item.slug}`;
      const updated = (item.updatedAt || item.publishedAt || item.createdAt).toISOString();
      return `<entry><title>${escapeXml(item.seoTitle || item.title)}</title><id>${escapeXml(link)}</id><link href="${escapeXml(link)}"/><updated>${updated}</updated><summary>${escapeXml(item.seoDescription || item.summary)}</summary></entry>`;
    });
    return res.type("application/atom+xml").send(`<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>${escapeXml(`${publication.name} · ${archive.tag.name}`)}</title><id>${escapeXml(channelUrl)}</id><link href="${escapeXml(feedUrl)}" rel="self"/><link href="${escapeXml(channelUrl)}"/><updated>${(archive.content[0]?.updatedAt || publication.updatedAt).toISOString()}</updated><subtitle>${escapeXml(`Conteúdos de ${archive.tag.name} em ${publication.name}.`)}</subtitle>${entries.join("")}</feed>`);
  });
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
