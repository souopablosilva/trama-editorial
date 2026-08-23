import { describe, expect, it } from "vitest";
import { filterTools, normalizeTools, serializeTools, toggleTool } from "../client/src/lib/workflowTools";

describe("workflow tool selection", () => {
  it("normalizes whitespace and deduplicates curated and custom tools without changing their first label", () => {
    expect(normalizeTools(" ChatGPT, Claude, chatgpt,  Assistente   interno ")).toEqual(["ChatGPT", "Claude", "Assistente interno"]);
    expect(serializeTools(["ChatGPT", " Claude ", "chatgpt", "Assistente interno"])).toBe("ChatGPT, Claude, Assistente interno");
  });

  it("supports adding and removing multiple selected tools", () => {
    expect(toggleTool("ChatGPT, Claude", "Gemini")).toBe("ChatGPT, Claude, Gemini");
    expect(toggleTool("ChatGPT, Claude, Gemini", "claude")).toBe("ChatGPT, Gemini");
  });

  it("filters the curated list by a case-insensitive search term", () => {
    expect(filterTools(["ChatGPT", "Claude", "Google Workspace", "GitHub Copilot"], "GO")).toEqual(["Google Workspace"]);
  });
});
