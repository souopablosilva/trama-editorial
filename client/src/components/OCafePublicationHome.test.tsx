import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ subscribe: vi.fn() }));
vi.mock("@/lib/trpc", () => ({ trpc: { newsletter: { subscribe: { useMutation: () => ({ mutate: mocks.subscribe, isPending: false }) } } } }));

import OCafePublicationHome from "./OCafePublicationHome";

describe("OCafePublicationHome", () => {
  it("expõe o atalho administrativo da home customizada", () => {
    const onOpenAdmin = vi.fn();
    render(<OCafePublicationHome publication={{ id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei", description: "Caderno de campo.", logoUrl: null, coverImageUrl: null, theme: null } as any} content={[]} navigation={[]} isContentLoading={false} onOpenContent={vi.fn()} onOpenAdmin={onOpenAdmin} />);

    fireEvent.click(screen.getByRole("button", { name: "Administrar caderno" }));
    expect(onOpenAdmin).toHaveBeenCalledOnce();
  });

  it("inscreve somente com consentimento e carrega interesses para a publicação correta", () => {
    render(<OCafePublicationHome publication={{ id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei", description: "Caderno de campo.", logoUrl: null, coverImageUrl: null, theme: null } as any} content={[]} navigation={[]} isContentLoading={false} onOpenContent={vi.fn()} onOpenAdmin={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Seu e-mail"), { target: { value: "leitora@cafe.example" } });
    fireEvent.click(screen.getByLabelText("Interesse Cafés"));
    fireEvent.click(screen.getByLabelText("Consentir em receber o bilhete"));
    fireEvent.click(screen.getByRole("button", { name: /quero receber/i }));

    expect(mocks.subscribe).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei", email: "leitora@cafe.example", source: "ocafe-home", consent: true, interests: ["Cafés"], frequency: "important" });
  });
});
