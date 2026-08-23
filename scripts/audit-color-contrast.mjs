const palettes = {
  oficinaSolar: {
    label: "Oficina Solar (recomendada)",
    ink: "#172126",
    paper: "#FFF9ED",
    surface: "#F2E9D8",
    clay: "#C64C31",
    clayDark: "#9E311F",
    claySoft: "#F8D5C8",
    petrol: "#006D77",
    petrolSoft: "#CBE7E4",
    citrus: "#D7F052",
    focus: "#005FCC",
    white: "#FFFFFF",
  },
  atlasEditorial: {
    label: "Atlas Editorial",
    ink: "#14252C",
    paper: "#F7F4EA",
    surface: "#E7ECE7",
    primary: "#1E6A75",
    primaryDark: "#164E57",
    accent: "#E4784B",
    accentSoft: "#F7D9CE",
    highlight: "#F4C95D",
    focus: "#005FCC",
    white: "#FFFFFF",
  },
  arquivoVerde: {
    label: "Arquivo Verde",
    ink: "#1C2B24",
    paper: "#F7F6EE",
    surface: "#E5E9D7",
    primary: "#3D6B4E",
    primaryDark: "#284A35",
    accent: "#C75C3D",
    accentSoft: "#F2D7CC",
    highlight: "#D3E364",
    focus: "#005FCC",
    white: "#FFFFFF",
  },
};

function hexToRgb(hex) {
  const normalized = hex.replace("#", "");
  return [0, 2, 4].map((index) => Number.parseInt(normalized.slice(index, index + 2), 16) / 255);
}

function linearize(channel) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [red, green, blue] = hexToRgb(hex).map(linearize);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function level(ratio) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA grande";
  return "falha";
}

for (const palette of Object.values(palettes)) {
  console.log(`\n${palette.label}`);
  console.log("Combinação".padEnd(28), "Contraste".padEnd(12), "Resultado");
  console.log("-".repeat(55));
  const pairs = [
    ["Tinta sobre papel", palette.ink, palette.paper],
    ["Tinta sobre superfície", palette.ink, palette.surface],
    ["Branco sobre primária", palette.white, palette.clay ?? palette.primary],
    ["Branco sobre primária escura", palette.white, palette.clayDark ?? palette.primaryDark],
    ["Tinta sobre acento claro", palette.ink, palette.claySoft ?? palette.accentSoft],
    ["Tinta sobre destaque", palette.ink, palette.citrus ?? palette.highlight],
    ["Branco sobre foco", palette.white, palette.focus],
  ];
  for (const [name, foreground, background] of pairs) {
    const ratio = contrast(foreground, background);
    console.log(name.padEnd(28), `${ratio.toFixed(2)}:1`.padEnd(12), level(ratio));
  }
}
