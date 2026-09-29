import { z } from "zod";

/**
 * Manifesto de tema no `package.json` do zip, paridade conceitual com o Ghost:
 * metadados do pacote + bloco `trama` com cores e settings customizados que
 * geram o formulário de configuração na página de Temas.
 */
export const THEME_MANIFEST_MAX_SETTINGS = 20;

const hexColorSchema = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Informe uma cor hexadecimal válida (#RRGGBB).");
const settingKeySchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/).max(60);

export const themeSettingDefSchema = z.object({
  key: settingKeySchema,
  type: z.enum(["color", "text", "select", "boolean"]),
  label: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).optional(),
  group: z.string().trim().max(60).optional(),
  default: z.union([hexColorSchema, z.string().trim().max(500), z.boolean()]),
  options: z.array(z.string().trim().min(1).max(120)).min(1).max(40).optional(),
  maxLen: z.number().int().min(1).max(2000).optional(),
}).superRefine((setting, context) => {
  if (setting.type === "select" && !setting.options?.length) context.addIssue({ code: z.ZodIssueCode.custom, message: `Setting "${setting.key}" do tipo select precisa declarar options.` });
  if (setting.type === "color") {
    const parsed = hexColorSchema.safeParse(setting.default);
    if (!parsed.success) context.addIssue({ code: z.ZodIssueCode.custom, message: `Setting "${setting.key}" do tipo color precisa de default hexadecimal.` });
  }
  if (setting.type === "boolean" && typeof setting.default !== "boolean") context.addIssue({ code: z.ZodIssueCode.custom, message: `Setting "${setting.key}" do tipo boolean precisa de default booleano.` });
  if (setting.type === "select" && typeof setting.default === "string" && setting.options && !setting.options.includes(setting.default)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: `O default de "${setting.key}" precisa estar entre as options.` });
  }
});

const versionMessage = "Informe uma versão semver válida (ex.: 1.0.0).";

export const themeManifestSchema = z.object({
  name: z.string({ message: "Informe o nome do tema." }).trim().min(1).max(80),
  version: z.string({ message: versionMessage }).trim().regex(/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/, versionMessage),
  description: z.string().trim().max(500).optional(),
  author: z.string().trim().max(120).optional(),
  license: z.string().trim().max(80).optional(),
  trama: z
    .object({
      colors: z.object({ background: hexColorSchema, foreground: hexColorSchema, accent: hexColorSchema }).partial().optional(),
      settings: z.array(themeSettingDefSchema).max(THEME_MANIFEST_MAX_SETTINGS, `Um tema pode declarar no máximo ${THEME_MANIFEST_MAX_SETTINGS} settings.`).optional(),
    })
    .optional(),
});

export type ThemeSettingDef = z.infer<typeof themeSettingDefSchema>;
export type ThemeManifest = z.infer<typeof themeManifestSchema>;
export type ThemeColors = NonNullable<NonNullable<ThemeManifest["trama"]>["colors"]>;

export function normalizeThemeId(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
