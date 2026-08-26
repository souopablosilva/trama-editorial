export const GITHUB_REMOTE = "github";
export const GITHUB_MAIN_BRANCH = "main";
export const EXPECTED_GITHUB_URL = "https://github.com/souopablosilva/trama-editorial.git";

export function validateGitHubSyncState({ branch, remoteUrl, remoteIsAncestor }) {
  const issues = [];

  if (branch !== GITHUB_MAIN_BRANCH) issues.push(`A sincronização só pode sair da branch ${GITHUB_MAIN_BRANCH}.`);
  if (remoteUrl !== EXPECTED_GITHUB_URL) issues.push("O remoto github não corresponde ao repositório privado configurado para este projeto.");
  if (!remoteIsAncestor) issues.push("O GitHub possui mudanças que não fazem parte do histórico local; atualize a branch antes de enviar alterações.");

  return issues;
}

export function shouldPushGitHub({ localHead, remoteHead }) {
  return localHead !== remoteHead;
}
