import { trpc } from "@/lib/trpc";
import { getAppLanguage, translate, type AppLanguage } from "@/lib/i18n";
import { type ReactNode, useEffect, useState } from "react";
import { useLocation } from "wouter";

function safeReturnTo(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/admin";
}

function TramaMark() {
  return <span aria-hidden="true" className="grid size-14 shrink-0 grid-cols-3 grid-rows-3 gap-px rounded-xl bg-[#172126] p-2"><span className="col-span-2 bg-[#F2A93B]" /><span className="row-span-2 bg-[#CBE7E4]" /><span className="bg-[#006D77]" /><span className="col-span-2 bg-[#FFFDF8]" /><span className="bg-[#F2A93B]" /></span>;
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

  return <main className="flex min-h-screen items-center justify-center bg-[linear-gradient(135deg,#1769D6_0%,#2186D5_100%)] p-5 text-[#172126] sm:p-8"><section className="w-full max-w-[640px] rounded-[10px] bg-white px-7 py-10 shadow-[0_24px_70px_rgba(7,45,112,.24)] sm:px-16 sm:py-14"><div className="flex items-center justify-center gap-4"><TramaMark /><span className="font-display text-3xl font-bold tracking-[-.06em] sm:text-4xl">Trama Editorial</span></div>{children}</section></main>;
}

export function LoginPage() {
  const language = getAppLanguage();
  const copy = authCopy(language);
  const [, setLocation] = useLocation();
  const search = new URLSearchParams(window.location.search);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = trpc.auth.login.useMutation({ onSuccess: () => setLocation(safeReturnTo(search.get("returnTo"))) });

  return <AuthShell language={language} title={copy.loginDocumentTitle}><h1 className="font-display mt-14 text-center text-4xl font-bold leading-tight tracking-[-.06em] sm:text-5xl">{copy.loginHeading}</h1><form className="mt-12 space-y-5" onSubmit={event => { event.preventDefault(); login.mutate({ email, password }); }}><label htmlFor="login-email" className="sr-only">{copy.emailLabel}</label><input id="login-email" required type="email" autoComplete="email" placeholder={copy.emailPlaceholder} aria-label={copy.emailLabel} value={email} onChange={event => setEmail(event.target.value)} className="h-16 w-full rounded-none border-0 border-b-2 border-[#CDD4DE] bg-[#FAFAFB] px-5 text-lg text-[#172126] outline-none placeholder:text-[#89919B] focus:border-[#1D75E8]" /><label htmlFor="login-password" className="sr-only">{copy.passwordLabel}</label><input id="login-password" required type="password" minLength={12} autoComplete="current-password" placeholder={copy.passwordPlaceholder} aria-label={copy.passwordLabel} value={password} onChange={event => setPassword(event.target.value)} className="h-16 w-full rounded-none border-0 border-b-2 border-[#CDD4DE] bg-[#FAFAFB] px-5 text-lg text-[#172126] outline-none placeholder:text-[#89919B] focus:border-[#1D75E8]" />{login.error && <p role="alert" className="rounded-lg bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{login.error.message}</p>}<button disabled={login.isPending} className="mx-auto mt-7 block min-w-[220px] rounded-lg bg-[#1D75E8] px-8 py-4 text-lg font-bold text-white shadow-[0_8px_18px_rgba(29,117,232,.24)] transition hover:bg-[#155FC4] disabled:opacity-50">{login.isPending ? copy.signingIn : copy.signIn}</button></form><p className="mt-10 text-center text-lg text-[#68717B]">{copy.noAccount} <button type="button" onClick={() => setLocation("/create-account")} className="font-semibold text-[#2186D5] hover:underline">{copy.signUp}</button></p></AuthShell>;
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

  if (invitation.isLoading) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><p className="mt-14 text-center text-lg text-[#68717B]">{copy.validatingInvitation}</p></AuthShell>;
  if (!invitation.data) return <AuthShell language={language} title={copy.createAccountDocumentTitle}><h1 className="font-display mt-14 text-center text-4xl font-bold tracking-[-.06em]">{copy.unavailableInvitation}</h1><p className="mt-5 text-center text-lg leading-7 text-[#68717B]">{copy.unavailableInvitationBody}</p></AuthShell>;
  return <AuthShell language={language} title={copy.createAccountDocumentTitle}><p className="mt-14 text-center font-mono-brand text-[10px] font-bold uppercase tracking-[.18em] text-[#006D77]">{copy.inviteFor} {invitation.data.accountName}</p><h1 className="font-display mt-4 text-center text-4xl font-bold tracking-[-.06em]">{copy.createAccountHeading}</h1><p className="mt-5 text-center text-lg leading-7 text-[#68717B]">{copy.invitationBody} <strong>{invitation.data.email}</strong>. {copy.invitationPasswordHint}</p><form className="mt-10 space-y-5" onSubmit={event => { event.preventDefault(); accept.mutate({ token, name, password }); }}><label htmlFor="invite-name" className="sr-only">{copy.nameLabel}</label><input id="invite-name" required minLength={2} autoComplete="name" placeholder={copy.namePlaceholder} aria-label={copy.nameLabel} value={name} onChange={event => setName(event.target.value)} className="h-16 w-full rounded-none border-0 border-b-2 border-[#CDD4DE] bg-[#FAFAFB] px-5 text-lg text-[#172126] outline-none placeholder:text-[#89919B] focus:border-[#1D75E8]" /><label htmlFor="invite-password" className="sr-only">{copy.passwordLabel}</label><input id="invite-password" required type="password" minLength={12} autoComplete="new-password" placeholder={copy.passwordPlaceholder} aria-label={copy.passwordLabel} value={password} onChange={event => setPassword(event.target.value)} className="h-16 w-full rounded-none border-0 border-b-2 border-[#CDD4DE] bg-[#FAFAFB] px-5 text-lg text-[#172126] outline-none placeholder:text-[#89919B] focus:border-[#1D75E8]" />{accept.error && <p role="alert" className="rounded-lg bg-[#FFF0ED] p-3 text-sm text-[#A43622]">{accept.error.message}</p>}<button disabled={accept.isPending} className="mx-auto mt-7 block min-w-[220px] rounded-lg bg-[#1D75E8] px-8 py-4 text-lg font-bold text-white shadow-[0_8px_18px_rgba(29,117,232,.24)] transition hover:bg-[#155FC4] disabled:opacity-50">{accept.isPending ? copy.preparing : copy.acceptInvitation}</button></form></AuthShell>;
}
