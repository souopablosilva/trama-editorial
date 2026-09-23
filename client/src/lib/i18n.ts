export type AppLanguage = "pt-BR" | "en";

export function getAppLanguage(language?: string | null): AppLanguage {
  const browserLanguage = language ?? (typeof navigator !== "undefined" ? navigator.language : "en-US");
  const normalized = browserLanguage.replace("_", "-").toLowerCase();
  return normalized === "pt-br" ? "pt-BR" : "en";
}

export const authCopy = {
  "pt-BR": {
    loginDocumentTitle: "Entrar · Trama Editorial",
    createAccountDocumentTitle: "Criar acesso · Trama Editorial",
    loginHeading: "Entre na sua conta",
    createAccountHeading: "Defina seu acesso",
    emailLabel: "E-mail",
    emailPlaceholder: "E-mail",
    passwordLabel: "Senha",
    passwordPlaceholder: "Senha",
    nameLabel: "Seu nome",
    namePlaceholder: "Seu nome",
    signIn: "Entrar",
    signingIn: "Entrando…",
    noAccount: "Ainda não tem uma conta?",
    signUp: "Cadastrar-se",
    inviteFor: "Convite para",
    invitationBody: "Este convite está vinculado a",
    invitationPasswordHint: "Escolha uma senha com pelo menos 12 caracteres.",
    acceptInvitation: "Aceitar convite",
    preparing: "Preparando…",
    validatingInvitation: "Validando convite…",
    unavailableInvitation: "Este convite não está disponível.",
    unavailableInvitationBody: "Ele pode ter expirado, sido revogado ou já ter sido utilizado.",
  },
  en: {
    loginDocumentTitle: "Sign in · Trama Editorial",
    createAccountDocumentTitle: "Create account · Trama Editorial",
    loginHeading: "Sign in to your account",
    createAccountHeading: "Set up your access",
    emailLabel: "Email address",
    emailPlaceholder: "Email address",
    passwordLabel: "Password",
    passwordPlaceholder: "Password",
    nameLabel: "Your name",
    namePlaceholder: "Your name",
    signIn: "Sign in",
    signingIn: "Signing in…",
    noAccount: "Don't have an account?",
    signUp: "Sign up",
    inviteFor: "Invitation for",
    invitationBody: "This invitation is linked to",
    invitationPasswordHint: "Choose a password with at least 12 characters.",
    acceptInvitation: "Accept invitation",
    preparing: "Preparing…",
    validatingInvitation: "Validating invitation…",
    unavailableInvitation: "This invitation is not available.",
    unavailableInvitationBody: "It may have expired, been revoked, or already been used.",
  },
} satisfies Record<AppLanguage, Record<string, string>>;
