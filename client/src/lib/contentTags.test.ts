import { describe, expect, it } from "vitest";
import { filterTags, normalizeTags, serializeTags, toggleTag } from "./contentTags";

describe("content tag selection", () => {
  it("normalizes whitespace and removes duplicate curated or custom tags", () => {
    expect(normalizeTags(" Reuniões, IA   generativa, reuniões,  Tag  interna ")).toEqual(["Reuniões", "IA generativa", "Tag interna"]);
    expect(serializeTags(["Reuniões", " IA generativa ", "reuniões", "Tag interna"])).toBe("Reuniões, IA generativa, Tag interna");
  });

  it("adds and removes selected tags without altering the remaining selection", () => {
    expect(toggleTag("Reuniões, Automação", "Workflow")).toBe("Reuniões, Automação, Workflow");
    expect(toggleTag("Reuniões, Automação, Workflow", "automação")).toBe("Reuniões, Workflow");
  });

  it("filters suggested tags without interfering with custom tags", () => {
    expect(filterTags(["Reuniões", "Planejamento", "IA generativa", "Gestores"], "PLANE")).toEqual(["Planejamento"]);
  });
});
