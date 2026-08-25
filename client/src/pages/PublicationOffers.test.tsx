import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ publication: { data: { id: 30001, name: "O café que te dei" }, isLoading: false }, offers: { data: [{ id: 5, publicationId: 30001, level: "pro", name: "Círculo Pro", summary: "Leituras aprofundadas para quem quer acompanhar o caderno.", priceLabel: "Em breve", benefits: ["Ensaios exclusivos", "Biblioteca expandida"], status: "published" }], isLoading: false } }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getBySlug: { useQuery: () => mocks.publication }, accessOffers: { useQuery: () => mocks.offers } } } }));

import PublicationOffers from "./PublicationOffers";

describe("PublicationOffers", () => {
  it("exibe somente benefícios publicados e navega para a conta da publicação", () => {
    window.history.pushState({}, "", "/p/o-cafe-que-te-dei/pro");
    render(<PublicationOffers />);
    expect(screen.getByText("Círculo Pro")).toBeInTheDocument();
    expect(screen.getByText("Ensaios exclusivos")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /acessar minha conta/i }));
    expect(window.location.pathname).toBe("/p/o-cafe-que-te-dei/conta");
  });
});
