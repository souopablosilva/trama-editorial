import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { contentItems, learningPathItems, learningPaths } from "../drizzle/schema";
import { duplicatePublicationLearningPath, getDb, setDbForTesting } from "./db";

const databaseIntegration = process.env.RUN_DB_INTEGRATION_TESTS === "true" ? it : it.skip;
const rollback = new Error("ROLLBACK_DUPLICATION_TEST");

describe("duplicação de trilhas contra banco transacional", () => {
  databaseIntegration("persiste cópia em rascunho, itens contextualizados e faz rollback integral", async () => {
    const database = await getDb();
    if (!database) throw new Error("DATABASE_URL é necessário para este teste integrado.");

    try {
      await database.transaction(async (tx: any) => {
        setDbForTesting(tx);
        const [content] = await tx.select({ id: contentItems.id }).from(contentItems).where(and(eq(contentItems.publicationId, 1), eq(contentItems.status, "published"))).limit(1);
        if (!content) throw new Error("O acervo de teste não possui conteúdo publicado da publicação 1.");
        const suffix = `trx-${Date.now()}`;
        await tx.insert(learningPaths).values({ publicationId: 1, title: "Trilha transacional", slug: suffix, summary: "Criada apenas dentro de uma transação de teste.", category: "Teste", level: "Começando", estimatedDuration: "1 min", coverImageUrl: null, status: "published", featured: false });
        const [source] = await tx.select({ id: learningPaths.id }).from(learningPaths).where(and(eq(learningPaths.publicationId, 1), eq(learningPaths.slug, suffix))).limit(1);
        if (!source) throw new Error("Não foi possível criar a trilha de origem transacional.");
        await tx.insert(learningPathItems).values({ learningPathId: source.id, contentItemId: content.id, sortOrder: 10, note: "Item contextual" });

        const duplicated = await duplicatePublicationLearningPath(1, source.id);
        const [copy] = await tx.select().from(learningPaths).where(and(eq(learningPaths.id, duplicated.id), eq(learningPaths.publicationId, 1))).limit(1);
        const copyItems = await tx.select().from(learningPathItems).where(eq(learningPathItems.learningPathId, duplicated.id));

        expect(copy).toMatchObject({ title: "Trilha transacional (cópia)", status: "draft", featured: false, publicationId: 1 });
        expect(copy?.slug).toMatch(new RegExp(`^${suffix}-copia-`));
        expect(copyItems).toEqual([expect.objectContaining({ contentItemId: content.id, note: "Item contextual" })]);
        throw rollback;
      });
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      setDbForTesting(null);
    }
  }, 30_000);

  databaseIntegration("rejeita no banco real uma trilha com item de outra publicação antes de criar a cópia", async () => {
    const database = await getDb();
    if (!database) throw new Error("DATABASE_URL é necessário para este teste integrado.");

    try {
      await database.transaction(async (tx: any) => {
        setDbForTesting(tx);
        const suffix = `externo-${Date.now()}`;
        await tx.insert(contentItems).values({ publicationId: 30001, type: "guide", status: "draft", title: "Conteúdo externo transacional", slug: suffix, summary: "Somente para validar rejeição transacional.", body: "Conteúdo externo de teste.", category: "Teste" });
        const [external] = await tx.select({ id: contentItems.id }).from(contentItems).where(and(eq(contentItems.publicationId, 30001), eq(contentItems.slug, suffix))).limit(1);
        if (!external) throw new Error("Não foi possível criar o conteúdo externo transacional.");
        await tx.insert(learningPaths).values({ publicationId: 1, title: "Trilha com item externo", slug: `trilha-${suffix}`, summary: "Não pode ser duplicada.", category: "Teste", level: "Começando", estimatedDuration: "1 min", coverImageUrl: null, status: "published", featured: false });
        const [source] = await tx.select({ id: learningPaths.id }).from(learningPaths).where(and(eq(learningPaths.publicationId, 1), eq(learningPaths.slug, `trilha-${suffix}`))).limit(1);
        if (!source) throw new Error("Não foi possível criar a trilha externa transacional.");
        await tx.insert(learningPathItems).values({ learningPathId: source.id, contentItemId: external.id, sortOrder: 10, note: null });

        await expect(duplicatePublicationLearningPath(1, source.id)).rejects.toThrow("Todos os conteúdos precisam pertencer a esta publicação.");
        const copies = await tx.select({ id: learningPaths.id }).from(learningPaths).where(and(eq(learningPaths.publicationId, 1), eq(learningPaths.title, "Trilha com item externo (cópia)")));
        expect(copies).toHaveLength(0);
        throw rollback;
      });
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      setDbForTesting(null);
    }
  }, 30_000);
});
