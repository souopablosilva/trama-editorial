import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const indexCss = readFileSync(new URL("../index.css", import.meta.url), "utf8");
const paletteFiles = [
  new URL("../pages/Home.tsx", import.meta.url),
  new URL("../pages/News.tsx", import.meta.url),
  new URL("../pages/WorkflowLibrary.tsx", import.meta.url),
  new URL("../pages/ContentDetail.tsx", import.meta.url),
  new URL("../pages/ContentPreview.tsx", import.meta.url),
  new URL("../pages/NotFound.tsx", import.meta.url),
  new URL("../components/ContentPresentation.tsx", import.meta.url),
  new URL("../components/ContentTagPicker.tsx", import.meta.url),
  new URL("../components/ContentToolPicker.tsx", import.meta.url),
  new URL("../pages/Admin.tsx", import.meta.url),
].map((file) => readFileSync(file, "utf8"));

describe("identidade Oficina Solar", () => {
  it("define os papéis de cor essenciais no tema global", () => {
    expect(indexCss).toContain("--paper: #FFF9ED");
    expect(indexCss).toContain("--ink: #172126");
    expect(indexCss).toContain("--clay: #C64C31");
    expect(indexCss).toContain("--petrol: #006D77");
    expect(indexCss).toContain("--citrus: #D7F052");
    expect(indexCss).toContain("--focus: #005FCC");
  });

  it("mantém os acentos roxos legados fora das rotas e componentes migrados", () => {
    const legacyPurple = /7F3DDB|6D26C5|A991EA|CDAEFF|EEE7F8|ECE7F6|F0ECF7|EAE4F2/;
    expect(paletteFiles.join("\n")).not.toMatch(legacyPurple);
  });
});
