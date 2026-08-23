import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";

const libraryRoot = "/home/ubuntu/workflow-library-tutoriais-de-ia";
const manifest = JSON.parse(await fs.readFile(path.join(libraryRoot, "workflow-manifest.json"), "utf8"));
const connection = await mysql.createConnection(process.env.DATABASE_URL);
const importStatus = process.env.IMPORT_STATUS ?? "published";
if (!["draft", "published"].includes(importStatus)) {
  throw new Error("IMPORT_STATUS must be 'draft' or 'published'.");
}

function between(markdown, start, end) {
  const startIndex = markdown.toLowerCase().indexOf(start.toLowerCase());
  if (startIndex < 0) return "";
  const contentStart = startIndex + start.length;
  const endIndex = end ? markdown.toLowerCase().indexOf(end.toLowerCase(), contentStart) : -1;
  return markdown.slice(contentStart, endIndex < 0 ? undefined : endIndex).trim();
}

function withoutFrontmatter(markdown) {
  return markdown.replace(/^(?:---|\+\+\+)[\s\S]*?(?:---|\+\+\+)\s*/m, "").trim();
}

function extractResult(markdown) {
  const match = markdown.match(/(?:^|\n)(?:#+\s*)?Resultado\s*\n([\s\S]*?)(?=\n(?:#+\s*)?Trabalho substituído|\n(?:#+\s*)?Quando usar|$)/i);
  return match?.[1]?.trim() ?? "";
}

function cleanText(value) {
  return value
    .replace(/^[-#*\s]+/gm, "")
    .replace(/\*\*/g, "")
    .replace(/\n{2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function read(relativePath) {
  return fs.readFile(path.join(libraryRoot, relativePath), "utf8");
}

const insertSql = `
  INSERT INTO contentItems
  (type, status, title, slug, summary, body, category, tools, level, duration, artifact, promptContent, skillContent, toolOptions, tags, qaChecklist, featured, publishedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE
    status = VALUES(status), title = VALUES(title), summary = VALUES(summary), body = VALUES(body), category = VALUES(category),
    tools = VALUES(tools), level = VALUES(level), duration = VALUES(duration), artifact = VALUES(artifact),
    promptContent = VALUES(promptContent), skillContent = VALUES(skillContent), toolOptions = VALUES(toolOptions),
    tags = VALUES(tags), qaChecklist = VALUES(qaChecklist), featured = VALUES(featured), publishedAt = VALUES(publishedAt), updatedAt = CURRENT_TIMESTAMP
`;

try {
  await connection.beginTransaction();
  let imported = 0;
  for (const [index, item] of manifest.workflows.entries()) {
    const [workflowMarkdown, promptContent, skillContent, qaChecklist] = await Promise.all([
      read(item.files.workflow),
      read(item.files.prompt),
      read(item.files.skill),
      read(item.files.workflow.replace("workflow.md", "qa-checks.md")),
    ]);
    const body = withoutFrontmatter(workflowMarkdown);
    const resultSection = extractResult(body);
    const toolOptions = between(body, "Ferramentas intercambiáveis", "Fluxo completo");
    const summary = cleanText(resultSection).slice(0, 1200) || `Workflow de ${item.category} para criar ${item.artifact}.`;
    const tags = [item.category, "workflow", item.artifact].join(", ");
    await connection.execute(insertSql, [
      "workflow",
      importStatus,
      item.title,
      item.slug,
      summary,
      body,
      item.category,
      "ChatGPT, Claude, Gemini",
      "Aplicando",
      `${item.estimatedMinutes} min`,
      item.artifact,
      promptContent,
      skillContent,
      toolOptions,
      tags,
      qaChecklist,
      importStatus === "published" && index % 20 === 0,
      importStatus === "published" ? new Date() : null,
    ]);
    imported += 1;
  }
  await connection.commit();
  console.log(`Imported ${imported} workflows as ${importStatus} from the editorial library.`);
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  await connection.end();
}
