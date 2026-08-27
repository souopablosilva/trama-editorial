import { OAUTH_STATE_COOKIE, encodeOAuthState } from "@shared/const";

export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

export const startLogin = (returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`) => {
  const safeReturnTo = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/admin";
  window.location.href = `/acessar?retorno=${encodeURIComponent(safeReturnTo)}`;
};
