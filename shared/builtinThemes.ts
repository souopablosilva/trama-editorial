import type { ThemeManifest } from "./themeManifest";

/** Tema embutido (o "Casper" do Trama): constante de código, sem seed no banco. */
export type BuiltinTheme = {
  themeId: string;
  manifest: ThemeManifest;
};

export const BUILTIN_THEMES: BuiltinTheme[] = [
  {
    themeId: "trama-default",
    manifest: {
      name: "Trama padrão",
      version: "1.0.0",
      description: "Tema editorial limpo e adaptável, a paleta clássica do Trama.",
      author: "Trama Editorial",
      license: "MIT",
      trama: {
        colors: { background: "#FFF9ED", foreground: "#172126", accent: "#006D77" },
        settings: [
          { key: "accent_color", type: "color", label: "Cor de destaque", description: "Usada em links, selos e chamadas da home.", group: "Cores", default: "#006D77" },
          { key: "show_content_section", type: "boolean", label: "Mostrar seção de conteúdo recente", group: "Home", default: true },
        ],
      },
    },
  },
  {
    themeId: "trama-noir",
    manifest: {
      name: "Trama Noir",
      version: "1.0.0",
      description: "Leitura noturna de alto contraste com acento menta.",
      author: "Trama Editorial",
      license: "MIT",
      trama: {
        colors: { background: "#101418", foreground: "#E8EEF2", accent: "#5EE0C2" },
        settings: [
          { key: "accent_color", type: "color", label: "Cor de destaque", group: "Cores", default: "#5EE0C2" },
          { key: "hero_kicker", type: "text", label: "Selo do destaque principal", group: "Home", default: "Publicação independente", maxLen: 60 },
        ],
      },
    },
  },
  {
    themeId: "trama-papel",
    manifest: {
      name: "Trama Papel",
      version: "1.0.0",
      description: "Neutro quente de papel, com acento terracota.",
      author: "Trama Editorial",
      license: "MIT",
      trama: {
        colors: { background: "#F6F1E7", foreground: "#2B2620", accent: "#C64C31" },
        settings: [
          { key: "accent_color", type: "color", label: "Cor de destaque", group: "Cores", default: "#C64C31" },
          { key: "density", type: "select", label: "Densidade da listagem", group: "Home", default: "confortável", options: ["compacta", "confortável", "ampla"] },
        ],
      },
    },
  },
];

export function getBuiltinTheme(themeId: string) {
  return BUILTIN_THEMES.find(theme => theme.themeId === themeId);
}
