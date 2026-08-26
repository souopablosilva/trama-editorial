import { describe, expect, it } from "vitest";
import { EXPECTED_GITHUB_URL, shouldPushGitHub, validateGitHubSyncState } from "../scripts/githubSyncPolicy.mjs";

describe("política de sincronização do GitHub", () => {
  it("protege a origem oficial do Trama Editorial", () => {
    expect(EXPECTED_GITHUB_URL).toBe("https://github.com/souopablosilva/trama-editorial.git");
  });

  it("aceita apenas a branch principal com o remoto privado esperado e histórico compatível", () => {
    expect(validateGitHubSyncState({ branch: "main", remoteUrl: EXPECTED_GITHUB_URL, remoteIsAncestor: true })).toEqual([]);
  });

  it("recusa branch, remoto ou histórico inseguros", () => {
    const issues = validateGitHubSyncState({ branch: "feature/teste", remoteUrl: "https://github.com/outro/repo.git", remoteIsAncestor: false });
    expect(issues).toHaveLength(3);
  });

  it("envia tanto um novo commit quanto uma versão publicada localmente ainda não espelhada", () => {
    expect(shouldPushGitHub({ localHead: "abc", remoteHead: "def" })).toBe(true);
    expect(shouldPushGitHub({ localHead: "abc", remoteHead: "abc" })).toBe(false);
  });
});
