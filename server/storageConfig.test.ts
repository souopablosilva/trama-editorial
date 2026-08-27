import { describe, expect, it, vi } from "vitest";

describe("configuração S3 compatível", () => {
  it("habilita o backend de bucket somente quando todas as credenciais estão presentes", async () => {
    vi.resetModules();
    vi.doMock("./_core/env", () => ({ ENV: { storageS3Endpoint: "https://storage.railway.app", storageS3Bucket: "trama-media", storageS3AccessKeyId: "key", storageS3SecretAccessKey: "secret" } }));
    const { hasS3StorageConfig } = await import("./storage");
    expect(hasS3StorageConfig()).toBe(true);
  });

  it("preserva o fallback quando a configuração S3 está incompleta", async () => {
    vi.resetModules();
    vi.doMock("./_core/env", () => ({ ENV: { storageS3Endpoint: "", storageS3Bucket: "", storageS3AccessKeyId: "", storageS3SecretAccessKey: "" } }));
    const { hasS3StorageConfig } = await import("./storage");
    expect(hasS3StorageConfig()).toBe(false);
  });
});
