import { expect, test } from "@playwright/test";

test.describe("navegação pública em português brasileiro", () => {
  test.use({ locale: "pt-BR" });

  test("prioriza Entrar e leva ao login", async ({ page }) => {
    const malformedRequests: string[] = [];
    page.on("request", request => { if (request.url().includes("%VITE_")) malformedRequests.push(request.url()); });
    await page.goto("/");
    expect(malformedRequests).toEqual([]);
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Cadastrar-se" })).toBeVisible();
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Entre na sua conta" })).toBeVisible();
    await expect(page.locator("main")).toHaveCSS("background-color", "rgb(243, 245, 247)");
  });

  test("abre diretamente o login restrito da plataforma em /admin", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Entrar para operar a plataforma" })).toBeVisible();
    await expect(page.getByText("Este acesso é restrito às pessoas administradoras da plataforma Trama.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cadastrar-se" })).not.toBeVisible();
  });

  test("cadastro aberto gera o endereço e valida a confirmação de senha", async ({ page }) => {
    await page.goto("/create-account");
    await expect(page.getByRole("heading", { name: "Crie sua conta gratuita" })).toBeVisible();
    await page.locator("#account-name").fill("Minha Revista");
    await expect(page.locator("#account-slug")).toHaveValue("minha-revista");
    await page.locator("#signup-password").fill("uma-senha-segura");
    await page.locator("#signup-confirm-password").fill("outra-senha-segura");
    await expect(page.getByRole("alert")).toBeVisible();
  });

  test("não redireciona aliases removidos para a hierarquia canônica", async ({ page }) => {
    await page.goto("/p/publicacao-antiga");
    await expect(page).toHaveURL(/\/p\/publicacao-antiga$/);
    await page.goto("/tutoriaisdeia");
    await expect(page).toHaveURL(/\/tutoriaisdeia$/);
  });
});

test.describe("fallback em inglês americano", () => {
  test.use({ locale: "es-ES" });

  test("usa inglês quando o locale não é suportado", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in to your account" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
    await page.getByRole("button", { name: "Forgot your password?" }).click();
    await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  });

  test("retorno do Checkout não concede acesso no cliente", async ({ page }) => {
    await page.goto("/billing/success?returnTo=%2Flogin");
    await expect(page.getByRole("heading", { name: "Payment received." })).toBeVisible();
    await expect(page.getByText(/signed webhook/)).toBeVisible();
    await page.getByRole("button", { name: "Return to offer" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
