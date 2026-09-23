import { trpc } from "@/lib/trpc";
import { getAppLanguage, translate, type AppLanguage } from "@/lib/i18n";
import { type ReactNode, useEffect, useState } from "react";
import { useLocation } from "wouter";

function safeReturnTo(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/admin";
}

function TramaMark() {
  return <span aria-hidden="true" className="grid size-10 shrink-0 grid-cols-3 grid-rows-3 gap-px rounded-xl bg-[#152133] p-1.5"><span className="col-span-2 bg-[#F2A93B]" /><span className="row-span-2 bg-[#CBE7E4]" /><span className="bg-[#277E76]" /><span className="col-span-2 bg-[#F5F4EF]" /><span className="bg-[#F2A93B]" /></span>;
}

function authCopy(language: AppLanguage) {
  return {
    loginDocumentTitle: translate("Sign in · Trama Editorial", language),
    createAccountDocumentTitle: translate("Create account · Trama Editorial", language),
    loginHeading: translate("Sign in to your account", language),
    createAccountHeading: translate("Set up your access", language),
    emailLabel: translate("Email address", language),
    emailPlaceholder: translate("Email address", language),
    passwordLabel: translate("Password", language),
    passwordPlaceholder: translate("Password", language),
    nameLabel: translate("Your name", language),
    namePlaceholder: translate("Your name", language),
    signIn: translate("Sign in", language),
    signingIn: translate("Signing in…", language),
    noAccount: translate("Don't have an account?", language),
    signUp: translate("Sign up", language),
    inviteFor: translate("Invitation for", language),
    invitationBody: translate("This invitation is linked to", language),
    invitationPasswordHint: translate("Choose a password with at least 12 characters.", language),
    acceptInvitation: translate("Accept invitation", language),
    preparing: translate("Preparing…", language),
    validatingInvitation: translate("Validating invitation…", language),
    unavailableInvitation: translate("This invitation is not available.", language),
    unavailableInvitationBody: translate("It may have expired, been revoked, or already been used.", language),
  };
}

function AuthShell({ children, language, title }: { children: ReactNode; language: AppLanguage; title: string }) {
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = title;
  }, [language, title]);

  return <main className="grid min-h-screen place-items-center bg-[#F3F5F7] p-5 text-[#152133]"><section className="w-full max-w-md rounded-[28px] border border-[#152133]/10 bg-white p-8 shadow-[0_28px_80px_rgba(15,24,39,.12)]"><div className="flex items-center justify-center gap-4"><TramaMark /><span className="font-display text-3xl font-bold tracking-[-.06em] sm:text-4xl">Trama Editorial</span></div>{children}</section></main>;
}

export function LoginPage() {
  const language = getAppLanguage();
  const copy = authCopy(language);
  const [, setLocation] = useLocation();
  const search = new URLSearchParams(window.location.search);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = trpc.auth.login.useMutation({ onSuccess: () => setLocation(safeReturnTo(search.get("returnTo"))) });

  return <AuthShell language={language} title={copy.loginDocumentTitle}><h1 className="font-display mt-6 text-center text-4xl font-bold leading-tight tracking-[-.06em]">{copy.loginHeading}</h1><form className="mt-8 space-y-4" onSubmit={event => { event.preventDefault(); login.mutate({ email, password }); }}><label htmlFor="login-email" className="sr-only">{copy.emailLabel}</label><input id="login-email" required type="email" autoComplete="email" placeholder={copy.emailPlaceholder} aria-label={copy.emailLabel} value={email} onChange={event => setEmail(event.target.value)} className="w-full rounded-xl border border-[#152133]/15 bg-white px-4 py-3 text-[#152133] outline-none placeholder:text-[#5E6C77] focus:border-[#277E76]" /><label htmlFor="login-password" className="sr-only">{copy.passwordLabel}</label><input id="login-password" required type="password" minLength={12} autoComplete="current-password" placeholder={copy.passwordPlaceholder} aria-label={copy.passwordLabel} value={password} onChange={event => setPassword(event.target.value)} className="w-full rounded-xl border border-[#152133]/15 bg-white px-4 py-3 text-[#152133] outline-none placeholder:text-[#5E6C77] focus:border-[#277E76]" />{login.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{login.error.message}</p>}<button disabled={login.isPending} className="w-full rounded-xl bg-[#152133] px-5 py-3 font-bold text-white transition hover:bg-[#277E76] disabled:opacity-50">{login.isPending ? copy.signingIn : copy.signIn}</button></form><p className="mt-6 text-center text-sm leading-6 text-[#5E6C77]">{copy.noAccount} <button type="button" onClick={() => setLocation("/create-account")} className="font-semibold text-[#277E76] hover:underline">{copy.signUp}</button></p></AuthShell>;
}

export function AcceptInvitationPage() {
  const language = getAppLanguage();
  const copy = authCopy(language);
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const invitation = trpc.auth.invitation.useQuery({ token }, { enabled: token.length >= 32, retry: false });
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const accept = trpc.auth.acceptInvitation.useMutation({ onSuccess: result => setLocation(`/${result.accountSlug}`) });

  if (invitation.isLoading) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><p className="mt-14 text-center text-lg text-[#5E6C77]">{copy.validatingInvitation}</p></AuthShell>;
  if (!invitation.data) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><h1 className="font-display mt-14 text-center text-4xl font-bold tracking-[-.06em]">{copy.unavailableInvitation}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.unavailableInvitationBody}</p></AuthShell>;
  return <AuthShell language={language} title={copy.createAccountDocumentTitle}><p className="mt-10 text-center font-mono-brand text-[10px] font-bold uppercase tracking-[.18em] text-[#277E76]">{copy.inviteFor} {invitation.data.accountName}</p><h1 className="font-display mt-4 text-center text-4xl font-bold tracking-[-.06em]">{copy.createAccountHeading}</h1><p className="mt-3 text-center leading-7 text-[#5E6C77]">{copy.invitationBody} <strong>{invitation.data.email}</strong>. {copy.invitationPasswordHint}</p><form className="mt-7 space-y-4" onSubmit={event => { event.preventDefault(); accept.mutate({ token, name, password }); }}><label htmlFor="invite-name" className="sr-only">{copy.nameLabel}</label><input id="invite-name" required minLength={2} autoComplete="name" placeholder={copy.namePlaceholder} aria-label={copy.nameLabel} value={name} onChange={event => setName(event.target.value)} className="w-full rounded-xl border border-[#152133]/15 bg-white px-4 py-3 text-[#152133] outline-none placeholder:text-[#5E6C77] focus:border-[#277E76]" /><label htmlFor="invite-password" className="sr-only">{copy.passwordLabel}</label><input id="invite-password" required type="password" minLength={12} autoComplete="new-password" placeholder={copy.passwordPlaceholder} aria-label={copy.passwordLabel} value={password} onChange={event => setPassword(event.target.value)} className="w-full rounded-xl border border-[#152133]/15 bg-white px-4 py-3 text-[#152133] outline-none placeholder:text-[#5E6C77] focus:border-[#277E76]" />{accept.error && <p role="alert" className="rounded-xl bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{accept.error.message}</p>}<button disabled={accept.isPending} className="w-full rounded-xl bg-[#277E76] px-5 py-3 font-bold text-white transition hover:bg-[#1E615B] disabled:opacity-50">{accept.isPending ? copy.preparing : copy.acceptInvitation}</button></form></AuthShell>;
}
