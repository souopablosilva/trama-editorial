// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import TramaHome from "@/pages/TramaHome";

const institutionalTitle = "Trama Editorial — sistema para criar, organizar e operar publicações independentes.";

describe("título institucional configurado", () => {
  it("expõe Trama Editorial como título do projeto", () => {
    expect(import.meta.env.VITE_APP_TITLE).toBe(institutionalTitle);
  });

  it("aplica o título e a assinatura institucional na página inicial", async () => {
    render(createElement(TramaHome));

    expect(screen.getAllByText("Trama Editorial").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Publicar\s*é só\s*o começo\./);
    expect(screen.getByText("Mesa editorial")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Transforme conteúdo em uma publicação que as pessoas acompanham/i })).toBeInTheDocument();
    expect(screen.queryByText("Muitas publicações. Nenhuma mistura.")).not.toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe(institutionalTitle));
  });
});
