import { canUsePlanCapability, getPlanDefinition, type AccountPlan, type PlanCapability } from "../shared/plans";
import { getAccountLicense, getPublicationBySlug } from "./db";

export const PLAN_REQUIRED_MESSAGE = "Este recurso está disponível em um plano avançado do Trama Editorial.";

export async function getAccountPlanAccess(accountId: number) {
  const license = await getAccountLicense(accountId);
  const plan = (license?.plan ?? "starter") as AccountPlan;
  return {
    license,
    plan,
    definition: getPlanDefinition(plan),
  };
}

export async function getPublicationPlanAccess(publicationSlug: string) {
  const publication = await getPublicationBySlug(publicationSlug);
  if (!publication) throw new Error("Publicação não encontrada.");
  const access = await getAccountPlanAccess(publication.accountId);
  return { publication, ...access };
}

export async function requireAccountCapability(accountId: number, capability: PlanCapability) {
  const access = await getAccountPlanAccess(accountId);
  if (!canUsePlanCapability(access.plan, capability)) throw new Error(PLAN_REQUIRED_MESSAGE);
  return access;
}

export async function requirePublicationCapability(publicationSlug: string, capability: PlanCapability) {
  const access = await getPublicationPlanAccess(publicationSlug);
  if (!canUsePlanCapability(access.plan, capability)) throw new Error(PLAN_REQUIRED_MESSAGE);
  return access;
}

export function assertVerifiedForPublishing(user: { emailVerifiedAt: Date | null; loginMethod?: string | null }, status: string) {
  if ((status === "published" || status === "scheduled") && user.loginMethod === "password" && !user.emailVerifiedAt) {
    throw new Error("Confirme seu e-mail antes de publicar conteúdo.");
  }
}

export function assertVerifiedForExternalDelivery(user: { emailVerifiedAt: Date | null; loginMethod?: string | null }) {
  if (user.loginMethod === "password" && !user.emailVerifiedAt) {
    throw new Error("Confirme seu e-mail antes de enviar mensagens externas.");
  }
}
