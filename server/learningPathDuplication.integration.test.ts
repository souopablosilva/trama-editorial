import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  source: { id: 91, publicationId: 1, title: "Trilha original", slug: "trilha-original", summary: "Resumo", category: "Produto", level: "Intermediário", estimatedDuration: "40 min", coverImageUrl: null },
  items: [{ learningPathId: 91, contentItemId: 61, sortOrder: 10, note: "Comece aqui" }, { learningPathId: 91, contentItemId: 62, sortOrder: 20, note: null }],
  ownedContent: [{ id: 61 }, { id: 62 }],
  insertedPaths: [] as any[],
  insertedItems: [] as any[],
  pathReadCount: 0,
}));

vi.mock("drizzle-orm/mysql2", () => ({
  drizzle: () => ({
    select: () => ({
      from: (table: any) => {
        const tableName = table?.[Symbol.for("drizzle:Name")];
        if (tableName === "contentItems") return { where: async () => store.ownedContent };
        return {
          where: () => ({
            limit: async () => {
              if (tableName === "learningPaths") {
                store.pathReadCount += 1;
                return store.pathReadCount === 1 ? [store.source] : [{ id: 333 }];
              }
              return store.ownedContent;
            },
            orderBy: async () => store.items,
          }),
        };
      },
    }),
    insert: (table: any) => ({
      values: async (values: any) => {
        if (table?.[Symbol.for("drizzle:Name")] === "learningPaths") store.insertedPaths.push(values);
        if (table?.[Symbol.for("drizzle:Name")] === "learningPathItems") store.insertedItems.push(values);
      },
    }),
  }),
}));

import { duplicatePublicationLearningPath } from "./db";

describe("duplicação integrada de trilhas", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "mysql://test:test@localhost/test");
    store.items = [{ learningPathId: 91, contentItemId: 61, sortOrder: 10, note: "Comece aqui" }, { learningPathId: 91, contentItemId: 62, sortOrder: 20, note: null }];
    store.ownedContent = [{ id: 61 }, { id: 62 }];
    store.insertedPaths.length = 0;
    store.insertedItems.length = 0;
    store.pathReadCount = 0;
  });

  it("persiste uma cópia em rascunho com slug novo e apenas os itens contextualizados", async () => {
    await expect(duplicatePublicationLearningPath(1, 91)).resolves.toEqual({ success: true, id: 333 });

    expect(store.insertedPaths[0]).toMatchObject({ publicationId: 1, title: "Trilha original (cópia)", status: "draft", featured: false });
    expect(store.insertedPaths[0].slug).toMatch(/^trilha-original-copia-/);
    expect(store.insertedItems[0]).toEqual([{ learningPathId: 333, contentItemId: 61, sortOrder: 10, note: "Comece aqui" }, { learningPathId: 333, contentItemId: 62, sortOrder: 20, note: null }]);
  });

  it("recusa itens que não pertencem à publicação antes de persistir a cópia", async () => {
    store.items = [{ learningPathId: 91, contentItemId: 61, sortOrder: 10, note: null }, { learningPathId: 91, contentItemId: 999, sortOrder: 20, note: null }];
    store.ownedContent = [{ id: 61 }];

    await expect(duplicatePublicationLearningPath(1, 91)).rejects.toThrow("Todos os conteúdos precisam pertencer a esta publicação.");
    expect(store.insertedPaths).toHaveLength(0);
    expect(store.insertedItems).toHaveLength(0);
  });
});
