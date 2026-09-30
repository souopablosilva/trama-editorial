import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: null as { role?: string; activeImpersonation?: { accountSlug: string; accountName: string; startedAt: Date } | null } | null,
  stop: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ auth: { me: { invalidate: mocks.invalidate } } }),
    accounts: {
      stopImpersonation: {
        useMutation: (options?: { onSuccess?: (result: { accountSlugs: string[] }) => void }) => ({
          mutate: () => {
            mocks.stop();
            options?.onSuccess?.({ accountSlugs: ["pablo-silva"] });
          },
          isPending: false,
        }),
      },
    },
  },
}));

import { ImpersonationBanner } from "./ImpersonationBanner";

describe("ImpersonationBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = null;
    window.history.pushState({}, "", "/pablo-silva/admin");
  });

  it("não renderiza sem impersonação ativa", () => {
    const { container } = render(<ImpersonationBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it("mostra a conta em modo de suporte e encerra pelo banner", async () => {
    const user = userEvent.setup();
    mocks.user = {
      role: "admin",
      activeImpersonation: { accountSlug: "pablo-silva", accountName: "Pablo Silva", startedAt: new Date("2030-01-01T12:00:00.000Z") },
    };

    render(<ImpersonationBanner />);

    expect(screen.getByText("Pablo Silva")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/modo de suporte/i);

    await user.click(screen.getByRole("button", { name: "Encerrar acesso" }));
    expect(mocks.stop).toHaveBeenCalled();
    expect(window.location.pathname).toBe("/admin/accounts/pablo-silva");
  });
});
