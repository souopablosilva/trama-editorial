import mysql from "mysql2/promise";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.log("[multiblog-indexes] DATABASE_URL não disponível; auditoria de EXPLAIN ignorada neste ambiente.");
  process.exit(0);
}

const checks = [
  {
    name: "conteúdo público",
    expectedIndex: "content_items_publication_status_published_idx",
    sql: "EXPLAIN SELECT id, title FROM contentItems WHERE publicationId = 1 AND status = 'published' ORDER BY publishedAt DESC LIMIT 24",
  },
  {
    name: "agenda editorial",
    expectedIndex: "content_items_publication_status_scheduled_idx",
    sql: "EXPLAIN SELECT id, title FROM contentItems WHERE publicationId = 1 AND status = 'scheduled' ORDER BY scheduledFor ASC LIMIT 24",
  },
  {
    name: "catálogo de tags",
    expectedIndex: "content_tags_publication_group_name_idx",
    sql: "EXPLAIN SELECT id, name FROM contentTags WHERE publicationId = 1 ORDER BY `group`, name LIMIT 100",
  },
  {
    name: "trilhas públicas",
    expectedIndex: "learning_paths_publication_status_updated_idx",
    sql: "EXPLAIN SELECT id, title FROM learningPaths WHERE publicationId = 1 AND status = 'published' ORDER BY updatedAt DESC LIMIT 24",
  },
  {
    name: "campanhas editoriais",
    expectedIndex: "newsletter_campaigns_publication_status_updated_idx",
    sql: "EXPLAIN SELECT id, title FROM newsletterCampaigns WHERE publicationId = 1 AND status = 'draft' ORDER BY updatedAt DESC LIMIT 24",
  },
  {
    name: "fila de destinatários",
    expectedIndex: "newsletter_deliveries_publication_campaign_status_idx",
    sql: "EXPLAIN SELECT id, email FROM newsletterCampaignDeliveries WHERE publicationId = 1 AND campaignId = 1 AND status = 'pending' LIMIT 100",
  },
  {
    name: "analytics editorial",
    expectedIndex: "content_events_publication_content_type_created_idx",
    sql: "EXPLAIN SELECT contentItemId, eventType, COUNT(*) FROM contentEvents WHERE publicationId = 1 GROUP BY contentItemId, eventType",
  },
  {
    name: "entitlements Pro",
    expectedIndex: "reader_entitlements_publication_status_level_idx",
    sql: "EXPLAIN SELECT userId FROM readerEntitlements WHERE publicationId = 1 AND status = 'active' AND level = 'pro'",
  },
  {
    name: "ofertas Pro",
    expectedIndex: "publication_access_offers_publication_status_updated_idx",
    sql: "EXPLAIN SELECT id, name, summary FROM publicationAccessOffers WHERE publicationId = 1 AND status = 'published' ORDER BY updatedAt DESC LIMIT 8",
  },
  {
    name: "auditoria administrativa",
    expectedIndex: "admin_audit_events_publication_created_idx",
    sql: "EXPLAIN SELECT id, action, summary FROM adminAuditEvents WHERE publicationId = 1 ORDER BY createdAt DESC LIMIT 80",
  },
  {
    name: "chaves de integração",
    expectedIndex: "publication_api_keys_publication_status_created_idx",
    sql: "EXPLAIN SELECT id, label, keyPrefix FROM publicationApiKeys WHERE publicationId = 1 AND status = 'active' ORDER BY createdAt DESC LIMIT 80",
  },
];

const connection = await mysql.createConnection(databaseUrl);

try {
  const results = [];
  for (const check of checks) {
    const [rows] = await connection.query(check.sql);
    const serializedPlan = rows.map((row) => Object.values(row).join(" ")).join("\n");
    const selected = rows.find((row) => Object.values(row).join(" ").includes(check.expectedIndex));
    if (!serializedPlan.includes(check.expectedIndex)) {
      throw new Error(`${check.name}: o plano não utilizou nem reconheceu o índice ${check.expectedIndex}. Plano: ${serializedPlan}`);
    }
    results.push({ consulta: check.name, indiceEsperado: check.expectedIndex, indiceSelecionado: selected ? check.expectedIndex : "optimizer-dependent", plano: selected?.id ?? "n/a" });
  }
  console.table(results);
} finally {
  connection.destroy();
}
