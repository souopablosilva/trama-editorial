export function normalizeTools(value: string | string[]) {
  const values = Array.isArray(value) ? value : value.split(",");
  const seen = new Set<string>();

  return values.reduce<string[]>((tools, raw) => {
    const tool = raw.trim().replace(/\s+/g, " ");
    const key = tool.toLocaleLowerCase("pt-BR");
    if (!tool || seen.has(key)) return tools;
    seen.add(key);
    tools.push(tool);
    return tools;
  }, []);
}

export function serializeTools(value: string | string[]) {
  return normalizeTools(value).join(", ");
}

export function toggleTool(value: string | string[], tool: string) {
  const current = normalizeTools(value);
  const normalizedTool = tool.trim().replace(/\s+/g, " ");
  const index = current.findIndex((item) => item.toLocaleLowerCase("pt-BR") === normalizedTool.toLocaleLowerCase("pt-BR"));
  return serializeTools(index >= 0 ? current.filter((_, itemIndex) => itemIndex !== index) : [...current, normalizedTool]);
}

export function filterTools(tools: string[], query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  return normalizedQuery ? tools.filter((tool) => tool.toLocaleLowerCase("pt-BR").includes(normalizedQuery)) : tools;
}
