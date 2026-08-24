export type EditorialDraft = { title: string; slug: string; summary: string; body: string; richContent?: string | null; status: "draft" | "published" };

export type EditorialQualityResult = { blocking: string[]; warnings: string[]; links: string[] };

const linkPattern = /https?:\/\/[^\s"'<>]+/g;

export function checkEditorialQuality(draft: EditorialDraft): EditorialQualityResult {
  const blocking: string[] = [];
  const warnings: string[] = [];
  const document = `${draft.body}\n${draft.richContent ?? ""}`;
  const links = Array.from(document.matchAll(linkPattern), match => match[0]);
  if (!draft.title.trim()) blocking.push("Inclua um título.");
  if (!draft.slug.trim()) blocking.push("Inclua um slug público.");
  if (!draft.summary.trim()) blocking.push("Inclua um resumo.");
  if (!draft.body.trim() && !draft.richContent?.trim()) blocking.push("Inclua conteúdo editorial.");
  if (draft.status === "published" && draft.summary.trim().length < 80) warnings.push("O resumo está curto para uma apresentação clara em busca e compartilhamento.");
  if (draft.status === "published" && draft.title.trim().length > 70) warnings.push("O título excede 70 caracteres e pode ser truncado em resultados de busca.");
  if (!links.length) warnings.push("Considere incluir ao menos um link de referência, ferramenta ou próximo passo.");
  for (const link of links) if (/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(link)) blocking.push(`O link ${link} não pode ser publicado.`);
  return { blocking, warnings, links };
}
