import { unzipSync } from "fflate";
import { normalizeThemeId, themeManifestSchema, THEME_MANIFEST_MAX_SETTINGS, type ThemeManifest } from "../shared/themeManifest";

/** Erro fatal de validação de tema, com código estável para mensagens e testes. */
export class ThemeValidationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ThemeValidationError";
    this.code = code;
  }
}

export type ThemeInspection = {
  manifest: ThemeManifest;
  themeId: string;
  warnings: string[];
  files: string[];
};

function str(entry: Uint8Array | undefined): string | undefined {
  if (!entry) return undefined;
  return new TextDecoder().decode(entry);
}

/** Inspeciona um zip de tema (paridade conceitual com o gscan do Ghost). Erros fatais lançam ThemeValidationError; warnings são acumulados. */
export function inspectThemeZip(zipBuffer: Uint8Array): ThemeInspection {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(zipBuffer);
  } catch {
    throw new ThemeValidationError("invalid_zip", "O arquivo enviado não é um zip válido.");
  }
  const names = Object.keys(files).filter(name => !name.endsWith("/"));
  if (!names.length) throw new ThemeValidationError("empty_zip", "O zip está vazio.");

  const packageJsonPath = names.find(name => name === "package.json") ?? names.find(name => name.endsWith("/package.json"));
  const packageJsonRaw = packageJsonPath ? str(files[packageJsonPath]) : undefined;
  if (!packageJsonRaw) throw new ThemeValidationError("missing_package_json", "O tema precisa conter um package.json na raiz do zip.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(packageJsonRaw);
  } catch {
    throw new ThemeValidationError("invalid_package_json", "O package.json não é um JSON válido.");
  }

  const result = themeManifestSchema.safeParse(parsed);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ThemeValidationError("invalid_manifest", `Manifesto inválido: ${issue?.path.join(".") || "tema"} — ${issue?.message ?? "verifique o package.json."}`);
  }
  const manifest = result.data;
  const themeId = normalizeThemeId(manifest.name);
  if (!themeId) throw new ThemeValidationError("invalid_name", "O nome do tema precisa gerar um identificador slug válido.");
  if (manifest.trama?.settings && new Set(manifest.trama.settings.map(setting => setting.key)).size !== manifest.trama.settings.length) {
    throw new ThemeValidationError("duplicate_setting_key", "O manifesto declara settings com chaves duplicadas.");
  }

  const warnings: string[] = [];
  if (!manifest.description) warnings.push("O tema não declarou description.");
  if (!manifest.author) warnings.push("O tema não declarou author.");
  for (const setting of manifest.trama?.settings ?? []) {
    if (setting.default === undefined || setting.default === "") warnings.push(`O setting "${setting.key}" não declarou default.`);
  }
  if (!manifest.trama?.colors) warnings.push("O tema não declarou trama.colors; a publicação manterá a paleta padrão.");

  return { manifest, themeId, warnings, files: names };
}

export function assertThemeZipSize(byteLength: number, maxBytes = 5 * 1024 * 1024) {
  if (!byteLength) throw new ThemeValidationError("empty_zip", "O arquivo enviado está vazio.");
  if (byteLength > maxBytes) throw new ThemeValidationError("zip_too_large", "O zip do tema deve ter no máximo 5 MB.");
}

export { THEME_MANIFEST_MAX_SETTINGS };
