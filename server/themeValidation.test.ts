import { zipSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { inspectThemeZip, ThemeValidationError } from "./themeValidation";

function makeZip(entries: Record<string, string | Uint8Array>) {
  const files: Record<string, Uint8Array> = {};
  for (const [name, content] of Object.entries(entries)) files[name] = typeof content === "string" ? strToU8(content) : content;
  return zipSync(files);
}

const validManifest = {
  name: "tema-teste",
  version: "1.2.3",
  description: "Tema de teste.",
  author: "Autora",
  license: "MIT",
  trama: {
    colors: { background: "#FFFFFF", foreground: "#111111", accent: "#006D77" },
    settings: [{ key: "accent_color", type: "color", label: "Destaque", default: "#006D77" }],
  },
};

describe("inspectThemeZip", () => {
  it("aceita um zip válido e devolve manifest, themeId e arquivos", () => {
    const inspection = inspectThemeZip(makeZip({ "package.json": JSON.stringify(validManifest), "assets/screen.css": "body{}" }));

    expect(inspection.themeId).toBe("tema-teste");
    expect(inspection.manifest.version).toBe("1.2.3");
    expect(inspection.warnings).toEqual([]);
    expect(inspection.files).toContain("assets/screen.css");
  });

  it("fatal: zip inválido", () => {
    expect(() => inspectThemeZip(strToU8("não-é-zip"))).toThrow(ThemeValidationError);
    expect(() => inspectThemeZip(strToU8("não-é-zip"))).toThrow(/zip válido/);
  });

  it("fatal: zip vazio", () => {
    expect(() => inspectThemeZip(makeZip({ "somente/pasta/": new Uint8Array(0) }))).toThrow(/vazio/);
  });

  it("fatal: package.json ausente", () => {
    expect(() => inspectThemeZip(makeZip({ "index.hbs": "x" }))).toThrow(/package\.json/);
  });

  it("fatal: package.json com JSON inválido", () => {
    expect(() => inspectThemeZip(makeZip({ "package.json": "{inválido" }))).toThrow(/JSON válido/);
  });

  it("fatal: name ausente", () => {
    const { name: _name, ...rest } = validManifest;
    expect(() => inspectThemeZip(makeZip({ "package.json": JSON.stringify(rest) }))).toThrow(ThemeValidationError);
  });

  it("fatal: name que não gera slug", () => {
    expect(() => inspectThemeZip(makeZip({ "package.json": JSON.stringify({ ...validManifest, name: "!!!" }) }))).toThrow(/slug/);
  });

  it("fatal: version ausente", () => {
    const { version: _version, ...rest } = validManifest;
    expect(() => inspectThemeZip(makeZip({ "package.json": JSON.stringify(rest) }))).toThrow(/versão semver/);
  });

  it("fatal: cor não-hex em trama.colors", () => {
    const manifest = { ...validManifest, trama: { colors: { background: "vermelho" } } };
    expect(() => inspectThemeZip(makeZip({ "package.json": JSON.stringify(manifest) }))).toThrow(/hexadecimal/);
  });

  it("fatal: select sem options", () => {
    const manifest = { ...validManifest, trama: { settings: [{ key: "densidade", type: "select", label: "Densidade", default: "ampla" }] } };
    expect(() => inspectThemeZip(makeZip({ "package.json": JSON.stringify(manifest) }))).toThrow(/options/);
  });

  it("fatal: mais de 20 settings", () => {
    const settings = Array.from({ length: 21 }, (_, index) => ({ key: `campo_${index}`, type: "text", label: `Campo ${index}`, default: "x" }));
    const manifest = { ...validManifest, trama: { settings } };
    expect(() => inspectThemeZip(makeZip({ "package.json": JSON.stringify(manifest) }))).toThrow(/máximo 20/);
  });

  it("fatal: chaves de settings duplicadas", () => {
    const setting = { key: "accent_color", type: "color", label: "Destaque", default: "#006D77" };
    const manifest = { ...validManifest, trama: { settings: [setting, { ...setting, label: "Outro" }] } };
    expect(() => inspectThemeZip(makeZip({ "package.json": JSON.stringify(manifest) }))).toThrow(/duplicadas/);
  });

  it("acumula warnings sem bloquear", () => {
    const manifest = {
      name: "tema-minimo",
      version: "0.1.0",
      trama: { settings: [{ key: "rodape", type: "text", label: "Rodapé", default: "" }] },
    };
    const inspection = inspectThemeZip(makeZip({ "package.json": JSON.stringify(manifest) }));

    expect(inspection.themeId).toBe("tema-minimo");
    expect(inspection.warnings.join(" ")).toMatch(/description/);
    expect(inspection.warnings.join(" ")).toMatch(/author/);
    expect(inspection.warnings.join(" ")).toMatch(/default/);
    expect(inspection.warnings.join(" ")).toMatch(/trama\.colors/);
  });
});
