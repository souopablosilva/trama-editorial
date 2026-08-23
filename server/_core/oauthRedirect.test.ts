import { describe, expect, it } from "vitest";
import { safeReturnTo } from "./oauthRedirect";

describe("safeReturnTo", () => {
  it("keeps allowed in-app routes", () => {
    expect(safeReturnTo("/admin")).toBe("/admin");
    expect(safeReturnTo("/admin?tab=content")).toBe("/admin?tab=content");
  });

  it("falls back to the home page for unsafe or malformed destinations", () => {
    expect(safeReturnTo("https://example.com")).toBe("/");
    expect(safeReturnTo("//example.com")).toBe("/");
    expect(safeReturnTo("/\\example.com")).toBe("/");
    expect(safeReturnTo()).toBe("/");
  });
});
