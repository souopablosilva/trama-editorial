import { describe, expect, it } from "vitest";
import { localAuthBypassEnabled } from "./env";

describe("localAuthBypassEnabled", () => {
  it("permite o bypass somente quando o ambiente é de desenvolvimento", () => {
    expect(localAuthBypassEnabled("development", "true")).toBe(true);
    expect(localAuthBypassEnabled("production", "true")).toBe(false);
    expect(localAuthBypassEnabled("test", "true")).toBe(false);
    expect(localAuthBypassEnabled("development", "false")).toBe(false);
  });
});
