import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  validatePublicationApiKey: vi.fn(),
  getPublicationBySlug: vi.fn(),
  listPublicationContentForAdmin: vi.fn(),
  getPublicationContentForIntegration: vi.fn(),
}));
vi.mock("./db", () => dbMocks);

import { publicationContentApiHandler, publicationContentDetailApiHandler } from "./publicationApi";

function responseMock() {
  const response: any = { statusCode: 200, body: undefined, headers: {} };
  response.setHeader = vi.fn((name, value) => { response.headers[name] = value; });
  response.status = vi.fn((statusCode) => { response.statusCode = statusCode; return response; });
  response.json = vi.fn((body) => { response.body = body; return response; });
  return response;
}

function requestMock(input: { authorization?: string; publicationSlug?: string; contentSlug?: string }) {
  return {
    params: { publicationSlug: input.publicationSlug ?? "blog-a", contentSlug: input.contentSlug ?? "guia" },
    get: vi.fn((name: string) => name.toLowerCase() === "authorization" ? input.authorization : undefined),
  } as any;
}

describe("publication API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.validatePublicationApiKey.mockResolvedValue({ id: 1, publicationId: 30 });
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 30, name: "Blog A", slug: "blog-a" });
  });

  it("recusa requisições sem bearer token", async () => {
    const response = responseMock();
    await publicationContentApiHandler(requestMock({}), response);
    expect(response.statusCode).toBe(401);
    expect(dbMocks.listPublicationContentForAdmin).not.toHaveBeenCalled();
  });

  it("não deixa uma chave atravessar a publicação à qual pertence", async () => {
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 31, name: "Blog B", slug: "blog-b" });
    const response = responseMock();
    await publicationContentApiHandler(requestMock({ authorization: "Bearer trama_pk_abcdefghijklmnopqrstuvwxyz012345", publicationSlug: "blog-b" }), response);
    expect(response.statusCode).toBe(404);
    expect(dbMocks.listPublicationContentForAdmin).not.toHaveBeenCalled();
  });

  it("lista e detalha somente conteúdo da publicação autorizada", async () => {
    dbMocks.listPublicationContentForAdmin.mockResolvedValue([{ id: 7, slug: "guia", status: "draft" }]);
    dbMocks.getPublicationContentForIntegration.mockResolvedValue({ id: 7, slug: "guia", status: "draft", title: "Guia" });
    const listResponse = responseMock();
    await publicationContentApiHandler(requestMock({ authorization: "Bearer trama_pk_abcdefghijklmnopqrstuvwxyz012345" }), listResponse);
    expect(listResponse.statusCode).toBe(200);
    expect(dbMocks.listPublicationContentForAdmin).toHaveBeenCalledWith(30);

    const detailResponse = responseMock();
    await publicationContentDetailApiHandler(requestMock({ authorization: "Bearer trama_pk_abcdefghijklmnopqrstuvwxyz012345", contentSlug: "guia" }), detailResponse);
    expect(detailResponse.statusCode).toBe(200);
    expect(dbMocks.getPublicationContentForIntegration).toHaveBeenCalledWith(30, "guia");
    expect(detailResponse.headers["cache-control"]).toBe("no-store");
  });
});
