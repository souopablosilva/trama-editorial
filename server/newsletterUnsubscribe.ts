import type { Request, Response } from "express";
import { unsubscribePublicationNewsletterSubscriber } from "./db";
import { verifyNewsletterUnsubscribeToken } from "./newsletterDelivery";

function copyFor(req: Request) {
  const portuguese = (req.get("accept-language") ?? "").toLowerCase().startsWith("pt-br");
  return portuguese
    ? {
        locale: "pt-BR" as const,
        title: "Cancelar inscrição",
        description: "Você deixará de receber esta newsletter. Esta ação não altera outras publicações do Trama.",
        action: "Confirmar cancelamento",
        success: "Inscrição cancelada.",
        successDescription: "Este endereço não receberá novas campanhas desta publicação.",
        invalid: "Este link de cancelamento não é válido.",
      }
    : {
        locale: "en-US" as const,
        title: "Unsubscribe",
        description: "You will stop receiving this newsletter. This does not affect other Trama publications.",
        action: "Confirm unsubscribe",
        success: "You are unsubscribed.",
        successDescription: "This address will not receive new campaigns from this publication.",
        invalid: "This unsubscribe link is not valid.",
      };
}

function page(locale: "pt-BR" | "en-US", title: string, description: string, action?: { label: string; token: string }) {
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${title} · Trama Editorial</title></head><body style="margin:0;background:#FFF9ED;color:#172126;font-family:Arial,sans-serif"><main style="min-height:100vh;display:grid;place-items:center;padding:24px"><section style="width:min(100%,520px);border:1px solid rgba(23,33,38,.12);border-radius:28px;background:white;padding:36px;box-sizing:border-box"><p style="margin:0 0 16px;color:#277E76;font-size:12px;letter-spacing:.12em;text-transform:uppercase">Trama Editorial</p><h1 style="margin:0;font-size:38px;line-height:1.05">${title}</h1><p style="margin:18px 0 0;color:#536168;line-height:1.7">${description}</p>${action ? `<form method="post" action="/unsubscribe?token=${encodeURIComponent(action.token)}" style="margin-top:28px"><button type="submit" style="border:0;border-radius:999px;background:#C64C31;color:white;padding:14px 20px;font-size:15px;font-weight:700;cursor:pointer">${action.label}</button></form>` : ""}</section></main></body></html>`;
}

function tokenFrom(req: Request) {
  return typeof req.query.token === "string" ? req.query.token : "";
}

export function newsletterUnsubscribePage(req: Request, res: Response) {
  const copy = copyFor(req);
  const token = tokenFrom(req);
  res.setHeader("Cache-Control", "no-store");
  try {
    verifyNewsletterUnsubscribeToken(token);
    return res.status(200).type("html").send(page(copy.locale, copy.title, copy.description, { label: copy.action, token }));
  } catch {
    return res.status(400).type("html").send(page(copy.locale, copy.title, copy.invalid));
  }
}

export async function newsletterUnsubscribeAction(req: Request, res: Response) {
  const copy = copyFor(req);
  res.setHeader("Cache-Control", "no-store");
  try {
    const payload = verifyNewsletterUnsubscribeToken(tokenFrom(req));
    await unsubscribePublicationNewsletterSubscriber(payload);
    if (req.body?.["List-Unsubscribe"] === "One-Click") return res.status(200).send("");
    return res.status(200).type("html").send(page(copy.locale, copy.success, copy.successDescription));
  } catch {
    return res.status(400).type("html").send(page(copy.locale, copy.title, copy.invalid));
  }
}
