import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/publicationHost", () => ({ getCustomPublicationHost: () => null }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getByDomain: { useQuery: () => ({ data: null, isLoading: false }) } } } }));
vi.mock("./AccountPortfolio", () => ({ default: () => <div>Portfólio de publicações da conta</div> }));

import PublicationAdminEntry from "./PublicationAdminEntry";

describe("PublicationAdminEntry", () => {
  it("usa o portfólio como primeira entrada administrativa fora de um domínio de publicação", () => {
    render(<PublicationAdminEntry />);

    expect(screen.getByText("Portfólio de publicações da conta")).toBeInTheDocument();
  });
});
