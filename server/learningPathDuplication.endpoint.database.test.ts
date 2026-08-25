import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { contentItems, learningPathItems, learningPaths } from "../drizzle/schema";
import { appRouter } from "./routers";
import { getDb, setDbForTesting } from "./db";

const databaseIntegration = process.env.RUN_DB_INTEGRATION_TESTS === "true" ? it : it.skip;
const rollback = new Error("ROLLBACK_ENDPOINT_DUPLICATION_TEST");

describe("endpoint contextual de duplicação de trilhas contra banco", () => {
  databaseIntegration("autoriza a proprietária e persiste a cópia em rascunho na publicação correta", async () => {
    const database = await getDb();
    if (!database) throw new Error("DATABASE_URL é necessário para este teste integrado.");

    try {
      await database.transaction(async (tx: any) => {
        setDbForTesting(tx);
        const [content] = await tx.select({ id: contentItems.id }).from(contentItems).where(and(eq(contentItems.publicationId, 1), eq(contentItems.status, "published"))).limit(1);
        if (!content) throw new Error("O acervo de teste não possui conteúdo publicado da publicação 1.");
        const suffix = `endpoint-${Date.now()}`;
        await tx.insert(learningPaths).values({ publicationId: 1, title: "Trilha endpoint", slug: suffix, summary: "Criada para testar o endpoint com rollback.", category: "Teste", level: "Começando", estimatedDuration: "1 min", coverImageUrl: null, status: "published", featured: false });
        const [source] = await tx.select({ id: learningPaths.id }).from(learningPaths).where(and(eq(learningPaths.publicationId, 1), eq(learningPaths.slug, suffix))).limit(1);
        if (!source) throw new Error("Não foi possível criar a trilha de origem do endpoint.");
        await tx.insert(learningPathItems).values({ learningPathId: source.id, contentItemId: content.id, sortOrder: 10, note: null });

        const caller = appRouter.createCaller({ user: { id: 1, role: "admin" }, req: { headers: { cookie: "" } }, res: {} } as any);
        const duplicated = await caller.publications.duplicateLearningPath({ publicationSlug: "tutoriais-de-ia", id: source.id });
        const [copy] = await tx.select().from(learningPaths).where(and(eq(learningPaths.id, duplicated.id), eq(learningPaths.publicationId, 1))).limit(1);
        const copyItems = await tx.select().from(learningPathItems).where(eq(learningPathItems.learningPathId, duplicated.id));

        expect(copy).toMatchObject({ title: "Trilha endpoint (cópia)", status: "draft", publicationId: 1 });
        expect(copyItems).toEqual([expect.objectContaining({ contentItemId: content.id })]);
        throw rollback;
      });
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      setDbForTesting(null);
    }
  }, 30_000);
});
