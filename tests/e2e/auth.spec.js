import { test, expect } from "@playwright/test";

test("fluxo público ConectaDoa permite cadastrar e consultar doadores", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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
  await page.getByLabel("Doador").selectOption({ label: nome });
  await page.getByLabel("Item do catálogo").selectOption({ label: "Arroz 5 kg (pacote)" });
  await page.getByLabel("Quantidade").fill("2");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await page.getByRole("button", { name: "Registrar doação" }).click();
  await expect(page.getByText("Doação registrada com sucesso.")).toBeVisible();
  await page.getByRole("link", { name: "Histórico" }).click();
  await expect(page.getByRole("heading", { name: "Histórico de doações" })).toBeVisible();
  await expect(page.getByText(nome)).toBeVisible();
  const doacaoRegistrada = page.getByRole("article").filter({ hasText: nome });
  await expect(doacaoRegistrada.getByText("Arroz 5 kg: 2 pacote")).toBeVisible();
});
