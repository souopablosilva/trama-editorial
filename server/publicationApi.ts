import type { Request, Response } from "express";
import {
  getPublicationBySlug,
  getPublicationContentForIntegration,
  listPublicationContentForAdmin,
  validatePublicationApiKey,
} from "./db";

function bearerSecret(req: Request) {
  const authorization = req.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(trama_pk_[A-Za-z0-9_-]+)$/);
  return match?.[1] ?? null;
}

async function authorizePublicationRequest(req: Request, res: Response) {
  const secret = bearerSecret(req);
  if (!secret) {
    res.status(401).json({ error: "unauthorized" });
    return null;
  }
  const apiKey = await validatePublicationApiKey(secret);
  if (!apiKey) {
    res.status(401).json({ error: "unauthorized" });
    return null;
  }
  const publicationSlug = String(req.params.publicationSlug ?? "").trim().toLowerCase();
  const publication = await getPublicationBySlug(publicationSlug);
  if (!publication || publication.id !== apiKey.publicationId) {
    res.status(404).json({ error: "not_found" });
    return null;
  }
  return publication;
}

export async function publicationContentApiHandler(req: Request, res: Response) {
  res.setHeader("cache-control", "no-store");
  try {
    const publication = await authorizePublicationRequest(req, res);
    if (!publication) return;
    const items = await listPublicationContentForAdmin(publication.id);
    res.status(200).json({ publication: { id: publication.id, name: publication.name, slug: publication.slug }, items });
  } catch (error) {
    console.error("[publication-api] Falha ao listar conteúdo", error);
    res.status(500).json({ error: "internal_error" });
  }
}

export async function publicationContentDetailApiHandler(req: Request, res: Response) {
  res.setHeader("cache-control", "no-store");
  try {
    const publication = await authorizePublicationRequest(req, res);
    if (!publication) return;
    const contentSlug = String(req.params.contentSlug ?? "").trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(contentSlug)) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    const content = await getPublicationContentForIntegration(publication.id, contentSlug);
    if (!content) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.status(200).json({ publication: { id: publication.id, name: publication.name, slug: publication.slug }, content });
  } catch (error) {
    console.error("[publication-api] Falha ao ler conteúdo", error);
    res.status(500).json({ error: "internal_error" });
  }
}
