import { describe, expect, it } from "vitest";
import { buildPublicationLearningPathDuplicateInput } from "./db";

describe("duplicação de trilhas contextuais", () => {
  it("cria um rascunho com novo slug e preserva os itens informados para validação de propriedade", () => {
    const duplicate = buildPublicationLearningPathDuplicateInput(
      { title: "Trilha original", slug: "trilha-original", summary: "Resumo", category: "Produto", level: "Intermediário", estimatedDuration: "40 min", coverImageUrl: null },
      [{ contentItemId: 11, note: "Comece aqui" }, { contentItemId: 12, note: null }],
      "teste",
    );

    expect(duplicate).toMatchObject({ title: "Trilha original (cópia)", slug: "trilha-original-copia-teste", status: "draft", featured: false });
    expect(duplicate.items).toEqual([{ contentItemId: 11, note: "Comece aqui" }, { contentItemId: 12, note: null }]);
  });
});
