import { test, expect } from "@playwright/test";

test("fluxo público ConectaDoa permite cadastrar e consultar doadores", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /ConectaDoa/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Doadores" }).first()).toBeVisible();

  const nome = `Doador E2E ${Date.now()}`;
  await page.getByLabel("Nome completo").fill(nome);
  await page.getByLabel("E-mail").fill(`e2e-${Date.now()}@exemplo.test`);
  await page.getByRole("button", { name: "Cadastrar doador" }).click();

  await expect(page.getByText(nome)).toBeVisible();
  await page.getByRole("link", { name: "Nova doação" }).click();
  await expect(page.getByRole("heading", { name: "Registrar nova doação" })).toBeVisible();
  await expect(page.getByLabel("Doador")).toBeVisible();
  await page.getByRole("link", { name: "Histórico" }).click();
  await expect(page.getByRole("heading", { name: "Histórico de doações" })).toBeVisible();
});
