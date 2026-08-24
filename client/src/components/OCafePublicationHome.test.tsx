import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import OCafePublicationHome from "./OCafePublicationHome";

describe("OCafePublicationHome", () => {
  it("expõe o atalho administrativo da home customizada", () => {
    const onOpenAdmin = vi.fn();
    render(<OCafePublicationHome publication={{ id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei", description: "Caderno de campo.", logoUrl: null, coverImageUrl: null, theme: null } as any} content={[]} navigation={[]} isContentLoading={false} onOpenContent={vi.fn()} onOpenAdmin={onOpenAdmin} />);

    fireEvent.click(screen.getByRole("button", { name: "Administrar caderno" }));
    expect(onOpenAdmin).toHaveBeenCalledOnce();
  });
});
