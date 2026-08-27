import { describe, expect, it } from "vitest";
import OCafePublicationHome from "./OCafePublicationHome";
import TutoriaisPublicationHome from "@/pages/Home";
import { resolvePublicationHome } from "./PublicationHomeRegistry";

describe("publication home registry", () => {
  it("uses the notebook experience selected in the publication theme", () => {
    expect(resolvePublicationHome("outro-blog", JSON.stringify({ home: "ocafe-notebook" }))).toBe(OCafePublicationHome);
  });

  it("keeps the standard CMS home for publications without a custom experience", () => {
    expect(resolvePublicationHome("outro-blog", JSON.stringify({ accent: "#006D77" }))).toBeNull();
  });

  it("restores the Solflare experience when it is selected only in the Tutoriais theme", () => {
    expect(resolvePublicationHome("tutoriais-de-ia", JSON.stringify({ preset: "solflare" }))).toBe(TutoriaisPublicationHome);
    expect(resolvePublicationHome("outro-blog", JSON.stringify({ preset: "trama-default" }))).toBeNull();
  });

  it("keeps the coffee publication on its authored home even if its theme is malformed", () => {
    expect(resolvePublicationHome("o-cafe-que-te-dei", "{tema-inválido")).toBe(OCafePublicationHome);
  });
});
