import { strToU8, zipSync } from "fflate";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  getPublicationBySlug: vi.fn(),
  getPublicationMembership: vi.fn(),
  getAccountLicense: vi.fn(),
  listPublicationThemes: vi.fn(),
  getPublicationTheme: vi.fn(),
  getActiveTheme: vi.fn(),
  getThemeSettings: vi.fn(),
  saveThemeSettings: vi.fn(),
  setPublicationActiveTheme: vi.fn(),
  upsertPublicationTheme: vi.fn(),
  deletePublicationTheme: vi.fn(),
  createPublicationAdminAuditEvent: vi.fn(),
}));

const storageMocks = vi.hoisted(() => ({
  storagePut: vi.fn(),
  storageDelete: vi.fn(),
}));

vi.mock("./db", () => dbMocks);
vi.mock("./storage", () => storageMocks);

import { appRouter } from "./routers";
import { PLAN_REQUIRED_MESSAGE } from "./planAccess";

const user = { id: 7, openId: "local-owner", email: "owner@trama.test", emailVerifiedAt: new Date(), name: "Owner", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() };
const context = { user, req: { protocol: "https", headers: {} }, res: { cookie: vi.fn(), clearCookie: vi.fn() } } as any;
const publicContext = { user: undefined, req: { protocol: "https", headers: {} }, res: { cookie: vi.fn(), clearCookie: vi.fn() } } as any;

const manifest = {
  name: "meu-tema",
  version: "1.0.0",
  description: "Tema próprio da publicação.",
  author: "Autora",
  license: "MIT",
  trama: {
    colors: { background: "#FFFFFF", foreground: "#111111", accent: "#006D77" },
    settings: [
      { key: "accent_color", type: "color", label: "Destaque", default: "#006D77" },
      { key: "hero_kicker", type: "text", label: "Selo", default: "Publicação", maxLen: 60 },
      { key: "density", type: "select", label: "Densidade", default: "ampla", options: ["compacta", "ampla"] },
      { key: "show_hero", type: "boolean", label: "Mostrar destaque", default: true },
    ],
  },
};

function zipBase64(entries: Record<string, string>) {
  const files: Record<string, Uint8Array> = {};
  for (const [name, content] of Object.entries(entries)) files[name] = strToU8(content);
  return Buffer.from(zipSync(files)).toString("base64");
}

describe("router themes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 12, accountId: 4, slug: "revista", name: "Revista", theme: null });
    dbMocks.getPublicationMembership.mockResolvedValue({ role: "owner" });
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 4, plan: "studio", status: "active", publicationLimit: 10, seatLimit: 10 });
    dbMocks.listPublicationThemes.mockResolvedValue([]);
    dbMocks.getActiveTheme.mockResolvedValue(null);
    dbMocks.getThemeSettings.mockResolvedValue({});
    dbMocks.saveThemeSettings.mockImplementation(async (_id: number, _themeId: string, values: Record<string, string>) => values);
    storageMocks.storagePut.mockResolvedValue({ key: "publications/12/themes/meu-tema/1.0.0_ab12cd.zip", url: "/manus-storage/x" });
  });

  it("lista builtins e uploads mesclados, com o ativo marcado e gate de upload", async () => {
    dbMocks.getActiveTheme.mockResolvedValue({ themeId: "trama-noir", version: "1.0.0", source: "builtin", manifest: {}, settings: {} });
    dbMocks.listPublicationThemes.mockResolvedValue([{ id: 5, themeId: "meu-tema", name: "Meu Tema", version: "1.0.0", description: "Próprio.", source: "upload", createdAt: new Date("2026-09-01"), manifest: JSON.stringify({ ...manifest, warnings: ["sem author"] }) }]);

    const result = await appRouter.createCaller(context).themes.list({ publicationSlug: "revista" });

    expect(result.canUpload).toBe(true);
    expect(result.activeThemeId).toBe("trama-noir");
    expect(result.themes.map(theme => theme.themeId)).toEqual(["trama-default", "trama-noir", "trama-papel", "meu-tema"]);
    expect(result.themes.find(theme => theme.themeId === "trama-noir")?.active).toBe(true);
    expect(result.themes.find(theme => theme.themeId === "meu-tema")?.warnings).toEqual(["sem author"]);
  });

  it("faz upload, guarda o zip e persiste warnings no manifest", async () => {
    dbMocks.upsertPublicationTheme.mockResolvedValue({ id: 5, themeId: "meu-tema", name: "meu-tema", version: "1.0.0", storageKey: "k" });

    const result = await appRouter.createCaller(context).themes.upload({ publicationSlug: "revista", fileName: "meu-tema.zip", fileBase64: zipBase64({ "package.json": JSON.stringify({ ...manifest, author: undefined }) }) });

    expect(result.themeId).toBe("meu-tema");
    expect(result.warnings.join(" ")).toMatch(/author/);
    expect(storageMocks.storagePut).toHaveBeenCalledWith(expect.stringContaining("publications/12/themes/meu-tema/"), expect.anything(), "application/zip");
    expect(dbMocks.upsertPublicationTheme).toHaveBeenCalled();
    const storedManifest = JSON.parse(dbMocks.upsertPublicationTheme.mock.calls[0][1].manifest);
    expect(storedManifest.warnings.length).toBeGreaterThan(0);
    expect(dbMocks.createPublicationAdminAuditEvent).toHaveBeenCalledWith(expect.objectContaining({ action: "theme.upload" }));
  });

  it("bloqueia upload sem a capability customTheme", async () => {
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 4, plan: "free", status: "active", publicationLimit: 1, seatLimit: 1 });

    await expect(appRouter.createCaller(context).themes.upload({ publicationSlug: "revista", fileName: "meu-tema.zip", fileBase64: zipBase64({ "package.json": JSON.stringify(manifest) }) })).rejects.toThrow(PLAN_REQUIRED_MESSAGE);
    expect(storageMocks.storagePut).not.toHaveBeenCalled();
  });

  it("ativa um tema embutido e aplica defaults de settings novos", async () => {
    const result = await appRouter.createCaller(context).themes.activate({ publicationSlug: "revista", themeId: "trama-default" });

    expect(result).toEqual({ themeId: "trama-default", version: "1.0.0" });
    expect(dbMocks.setPublicationActiveTheme).toHaveBeenCalledWith(12, { themeId: "trama-default", version: "1.0.0" });
    expect(dbMocks.saveThemeSettings).toHaveBeenCalledWith(12, "trama-default", { accent_color: "#006D77", show_content_section: "true" });
    expect(dbMocks.createPublicationAdminAuditEvent).toHaveBeenCalledWith(expect.objectContaining({ action: "publication.theme.activate" }));
  });

  it("mantém settings já salvas ao ativar (só chaves novas ganham default)", async () => {
    dbMocks.getThemeSettings.mockResolvedValue({ accent_color: "#FF0000" });

    await appRouter.createCaller(context).themes.activate({ publicationSlug: "revista", themeId: "trama-default" });

    expect(dbMocks.saveThemeSettings).toHaveBeenCalledWith(12, "trama-default", { show_content_section: "true" });
  });

  it("ativa um tema instalado e recusa ativação de tema inexistente", async () => {
    dbMocks.getPublicationTheme.mockImplementation(async (_id: number, themeId: string) => themeId === "meu-tema" ? { id: 5, themeId: "meu-tema", name: "Meu Tema", version: "2.1.0", manifest: JSON.stringify(manifest), source: "upload" } : undefined);

    await expect(appRouter.createCaller(context).themes.activate({ publicationSlug: "revista", themeId: "meu-tema" })).resolves.toEqual({ themeId: "meu-tema", version: "2.1.0" });
    await expect(appRouter.createCaller(context).themes.activate({ publicationSlug: "revista", themeId: "fantasma" })).rejects.toThrow(/não encontrado/);
  });

  it("recusa excluir tema embutido e volta ao padrão ao excluir o tema ativo", async () => {
    dbMocks.getPublicationTheme.mockResolvedValue({ id: 5, themeId: "meu-tema", name: "Meu Tema", version: "1.0.0", storageKey: "themes/meu-tema.zip", source: "upload" });
    dbMocks.getActiveTheme.mockResolvedValue({ themeId: "meu-tema", version: "1.0.0", source: "upload", manifest, settings: {} });
    dbMocks.deletePublicationTheme.mockResolvedValue({ id: 5, themeId: "meu-tema", storageKey: "themes/meu-tema.zip" });

    await expect(appRouter.createCaller(context).themes.remove({ publicationSlug: "revista", themeId: "trama-noir" })).rejects.toThrow(/não podem ser excluídos/);

    const result = await appRouter.createCaller(context).themes.remove({ publicationSlug: "revista", themeId: "meu-tema" });
    expect(result).toEqual({ removed: true, activeThemeId: "trama-default" });
    expect(dbMocks.setPublicationActiveTheme).toHaveBeenCalledWith(12, { themeId: "trama-default", version: "1.0.0" });
    expect(storageMocks.storageDelete).toHaveBeenCalledWith("themes/meu-tema.zip");
  });

  it("salva somente chaves declaradas no manifest do tema ativo, com validação de tipo", async () => {
    dbMocks.getActiveTheme.mockResolvedValue({ themeId: "meu-tema", version: "1.0.0", source: "upload", manifest, settings: {} });

    const result = await appRouter.createCaller(context).themes.saveSettings({ publicationSlug: "revista", themeId: "meu-tema", values: { accent_color: "#123456", show_hero: "false", density: "compacta" } });
    expect(result.settings).toEqual({ accent_color: "#123456", show_hero: "false", density: "compacta" });

    await expect(appRouter.createCaller(context).themes.saveSettings({ publicationSlug: "revista", themeId: "meu-tema", values: { desconhecido: "x" } })).rejects.toThrow(/não declara/);
    await expect(appRouter.createCaller(context).themes.saveSettings({ publicationSlug: "revista", themeId: "meu-tema", values: { accent_color: "vermelho" } })).rejects.toThrow(/hexadecimal/);
    await expect(appRouter.createCaller(context).themes.saveSettings({ publicationSlug: "revista", themeId: "meu-tema", values: { density: "gigante" } })).rejects.toThrow(/opções/);
    await expect(appRouter.createCaller(context).themes.saveSettings({ publicationSlug: "revista", themeId: "trama-noir", values: { accent_color: "#123456" } })).rejects.toThrow(/tema ativo/);
  });

  it("activeFor é público e devolve cores e settings efetivos", async () => {
    dbMocks.getActiveTheme.mockResolvedValue({ themeId: "trama-noir", version: "1.0.0", source: "builtin", manifest: { name: "Trama Noir", version: "1.0.0", trama: { colors: { background: "#101418", foreground: "#E8EEF2", accent: "#5EE0C2" } } }, settings: { accent_color: "#5EE0C2" } });

    const result = await appRouter.createCaller(publicContext).themes.activeFor({ slug: "revista" });
    expect(result).toMatchObject({ themeId: "trama-noir", source: "builtin", colors: { background: "#101418", accent: "#5EE0C2" } });
    expect(result?.settings.accent_color).toBe("#5EE0C2");

    dbMocks.getActiveTheme.mockResolvedValue(null);
    await expect(appRouter.createCaller(publicContext).themes.activeFor({ slug: "revista" })).resolves.toBeNull();
  });

  it("exige papel de proprietária ou editora nas procedures protegidas", async () => {
    dbMocks.getPublicationMembership.mockResolvedValue({ role: "author" });
    await expect(appRouter.createCaller(context).themes.list({ publicationSlug: "revista" })).rejects.toThrow(/permissão/);
    await expect(appRouter.createCaller(context).themes.activate({ publicationSlug: "revista", themeId: "trama-default" })).rejects.toThrow(/permissão/);
  });
});
