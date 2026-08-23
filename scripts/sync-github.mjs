import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { GITHUB_MAIN_BRANCH, GITHUB_REMOTE, shouldPushGitHub, validateGitHubSyncState } from "./githubSyncPolicy.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function run(command, args) {
  return execFileSync(command, args, { cwd: projectRoot, encoding: "utf8" }).trim();
}

function hasRemoteCommit() {
  try {
    run("git", ["rev-parse", "--verify", `${GITHUB_REMOTE}/${GITHUB_MAIN_BRANCH}`]);
    return true;
  } catch {
    return false;
  }
}

function isRemoteAncestor() {
  if (!hasRemoteCommit()) return true;
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", `${GITHUB_REMOTE}/${GITHUB_MAIN_BRANCH}`, "HEAD"], { cwd: projectRoot, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function sync(message) {
  if (!message) throw new Error('Informe uma mensagem, por exemplo: pnpm sync:github -- "feat: adicionar filtro por ferramenta"');

  const branch = run("git", ["branch", "--show-current"]);
  const remoteUrl = run("git", ["remote", "get-url", GITHUB_REMOTE]);

  run("git", ["fetch", GITHUB_REMOTE, GITHUB_MAIN_BRANCH]);
  const issues = validateGitHubSyncState({ branch, remoteUrl, remoteIsAncestor: isRemoteAncestor() });
  if (issues.length) throw new Error(issues.join("\n"));

  if (run("git", ["status", "--short"])) {
    run("git", ["add", "-A"]);
    run("git", ["commit", "-m", message]);
  }

  const localHead = run("git", ["rev-parse", "HEAD"]);
  const remoteHead = hasRemoteCommit() ? run("git", ["rev-parse", `${GITHUB_REMOTE}/${GITHUB_MAIN_BRANCH}`]) : "";
  if (shouldPushGitHub({ localHead, remoteHead })) {
    run("git", ["push", GITHUB_REMOTE, GITHUB_MAIN_BRANCH]);
    console.log(`Sincronização concluída em ${GITHUB_REMOTE}/${GITHUB_MAIN_BRANCH}.`);
    return;
  }

  console.log("GitHub já está sincronizado; não há mudanças para registrar.");
}

sync(process.argv.slice(2).join(" ").trim());
