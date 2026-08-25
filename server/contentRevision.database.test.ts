import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { contentItems, contentRevisions } from "../drizzle/schema";
import { getDb, restoreContentRevision, setDbForTesting } from "./db";

const databaseIntegration = process.env.RUN_DB_INTEGRATION_TESTS === "true" ? it : it.skip;
const rollback = new Error("ROLLBACK_REVISION_TEST");

describe("restauração de revisões contra banco transacional", () => {
  databaseIntegration("restaura um snapshot do próprio conteúdo e desfaz todos os dados de teste", async () => {
    const database = await getDb();
    if (!database) throw new Error("DATABASE_URL é necessário para este teste integrado.");

    try {
      await database.transaction(async (tx: any) => {
        setDbForTesting(tx);
        const suffix = `revision-${Date.now()}`;
        await tx.insert(contentItems).values({ publicationId: 1, type: "guide", status: "draft", title: "Versão original", slug: suffix, summary: "Resumo original", body: "Corpo original", category: "Teste" });
        const [content] = await tx.select().from(contentItems).where(and(eq(contentItems.publicationId, 1), eq(contentItems.slug, suffix))).limit(1);
        if (!content) throw new Error("Não foi possível criar o conteúdo transacional.");
        await tx.insert(contentRevisions).values({ publicationId: 1, contentItemId: content.id, version: 1, authorUserId: 1, changeNote: "Snapshot transacional", snapshot: JSON.stringify({ type: "guide", status: "draft", title: "Versão restaurada", slug: suffix, summary: "Resumo restaurado", body: "Corpo restaurado", category: "Teste", tools: "", level: "Começando", duration: "5 min", artifact: "Leitura", tags: "", featured: false }) });
        const [revision] = await tx.select({ id: contentRevisions.id }).from(contentRevisions).where(and(eq(contentRevisions.publicationId, 1), eq(contentRevisions.contentItemId, content.id))).limit(1);
        if (!revision) throw new Error("Não foi possível criar a revisão transacional.");
        await tx.update(contentItems).set({ title: "Versão alterada", summary: "Resumo alterado", body: "Corpo alterado" }).where(eq(contentItems.id, content.id));

        await expect(restoreContentRevision(1, content.id, revision.id)).resolves.toEqual({ success: true });
        const [restored] = await tx.select().from(contentItems).where(and(eq(contentItems.id, content.id), eq(contentItems.publicationId, 1))).limit(1);
        expect(restored).toMatchObject({ title: "Versão restaurada", summary: "Resumo restaurado", body: "Corpo restaurado", publicationId: 1 });
        throw rollback;
      });
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      setDbForTesting(null);
    }
  }, 30_000);

  databaseIntegration("rejeita snapshot de outra publicação sem alterar o conteúdo local", async () => {
    const database = await getDb();
    if (!database) throw new Error("DATABASE_URL é necessário para este teste integrado.");

    try {
      await database.transaction(async (tx: any) => {
        setDbForTesting(tx);
        const suffix = `revision-external-${Date.now()}`;
        await tx.insert(contentItems).values([
          { publicationId: 1, type: "guide", status: "draft", title: "Conteúdo local", slug: `${suffix}-local`, summary: "Resumo local", body: "Corpo local", category: "Teste" },
          { publicationId: 30001, type: "guide", status: "draft", title: "Conteúdo externo", slug: `${suffix}-external`, summary: "Resumo externo", body: "Corpo externo", category: "Teste" },
        ]);
        const [local] = await tx.select().from(contentItems).where(and(eq(contentItems.publicationId, 1), eq(contentItems.slug, `${suffix}-local`))).limit(1);
        const [external] = await tx.select().from(contentItems).where(and(eq(contentItems.publicationId, 30001), eq(contentItems.slug, `${suffix}-external`))).limit(1);
        if (!local || !external) throw new Error("Não foi possível criar conteúdos de isolamento.");
        await tx.insert(contentRevisions).values({ publicationId: 30001, contentItemId: external.id, version: 1, authorUserId: 1, changeNote: "Snapshot externo", snapshot: JSON.stringify({ title: "Não pode restaurar" }) });
        const [externalRevision] = await tx.select({ id: contentRevisions.id }).from(contentRevisions).where(and(eq(contentRevisions.publicationId, 30001), eq(contentRevisions.contentItemId, external.id))).limit(1);
        if (!externalRevision) throw new Error("Não foi possível criar a revisão externa.");

        await expect(restoreContentRevision(1, local.id, externalRevision.id)).rejects.toThrow("Versão não encontrada nesta publicação.");
        const [unchanged] = await tx.select({ title: contentItems.title }).from(contentItems).where(and(eq(contentItems.id, local.id), eq(contentItems.publicationId, 1))).limit(1);
        expect(unchanged?.title).toBe("Conteúdo local");
        throw rollback;
      });
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      setDbForTesting(null);
    }
  }, 30_000);
});
