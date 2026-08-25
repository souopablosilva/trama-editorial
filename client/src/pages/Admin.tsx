import { Redirect } from "wouter";

/** Compatibilidade de importação para o antigo painel administrativo global. */
export default function Admin() {
  return <Redirect to="/admin" />;
}
