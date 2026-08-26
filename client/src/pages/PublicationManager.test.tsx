import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  invalidate: vi.fn(),
  publications: { data: [{ publication: { id: 30001, slug: "o-cafe-que-te-dei", name: "O café que te dei", description: "Caderno de campo." }, role: "owner" }], isLoading: false },
  accounts: { data: [{ account: { id: 1, slug: "pablo-silva", name: "Pablo Silva" }, role: "owner" }], isLoading: false },
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: { role: "admin" }, loading: false, isAuthenticated: true }) }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { mine: { invalidate: mocks.invalidate } } }),
    publications: {
      mine: { useQuery: () => mocks.publications },
      create: { useMutation: () => ({ mutate: mocks.create, isPending: false }) },
    },
    accounts: { mine: { useQuery: () => mocks.accounts } },
  },
}));

import { PublicationManager } from "./PublicationManager";

describe("PublicationManager", () => {
  beforeEach(() => { vi.clearAllMocks(); window.history.pushState({}, "", "/admin"); });

  it("abre o workspace contextual ao administrar uma publicação", async () => {
    const user = userEvent.setup();
    render(<PublicationManager />);

    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /abrir operação/i }));
    expect(window.location.pathname).toBe("/p/o-cafe-que-te-dei/admin");
  });
});
