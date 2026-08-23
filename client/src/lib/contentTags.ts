export function normalizeTags(value: string | string[]) {
  const values = Array.isArray(value) ? value : value.split(",");
  const seen = new Set<string>();

  return values.reduce<string[]>((tags, raw) => {
    const tag = raw.trim().replace(/\s+/g, " ");
    const key = tag.toLocaleLowerCase("pt-BR");
    if (!tag || seen.has(key)) return tags;
    seen.add(key);
    tags.push(tag);
    return tags;
  }, []);
}

export function serializeTags(value: string | string[]) {
  return normalizeTags(value).join(", ");
}

export function toggleTag(value: string | string[], tag: string) {
  const current = normalizeTags(value);
  const normalizedTag = tag.trim().replace(/\s+/g, " ");
  const index = current.findIndex((item) => item.toLocaleLowerCase("pt-BR") === normalizedTag.toLocaleLowerCase("pt-BR"));
  return serializeTags(index >= 0 ? current.filter((_, itemIndex) => itemIndex !== index) : [...current, normalizedTag]);
}

export function filterTags(tags: string[], query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  return normalizedQuery ? tags.filter((tag) => tag.toLocaleLowerCase("pt-BR").includes(normalizedQuery)) : tags;
}
