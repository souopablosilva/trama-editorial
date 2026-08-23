import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { GITHUB_MAIN_BRANCH, GITHUB_REMOTE, validateGitHubSyncState } from "./githubSyncPolicy.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const run = (command, args) => execFileSync(command, args, { cwd: projectRoot, encoding: "utf8" }).trim();

const branch = run("git", ["branch", "--show-current"]);
const remoteUrl = run("git", ["remote", "get-url", GITHUB_REMOTE]);
run("git", ["fetch", GITHUB_REMOTE, GITHUB_MAIN_BRANCH]);

let remoteIsAncestor = true;
try {
  execFileSync("git", ["merge-base", "--is-ancestor", `${GITHUB_REMOTE}/${GITHUB_MAIN_BRANCH}`, "HEAD"], { cwd: projectRoot, stdio: "ignore" });
} catch {
  remoteIsAncestor = false;
}

const issues = validateGitHubSyncState({ branch, remoteUrl, remoteIsAncestor });
if (issues.length) throw new Error(issues.join("\n"));

console.log(`Configuração de sincronização válida: ${GITHUB_REMOTE}/${GITHUB_MAIN_BRANCH}.`);
