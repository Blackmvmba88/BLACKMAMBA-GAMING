import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function login(page: Page, user: string, password: string) {
  await page.getByRole("navigation").getByRole("button", { name: "Perfil" }).click();
  await page.getByLabel("Usuario").fill(user);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText(`Sesión de ${user}`)).toBeVisible();
}

test("portal, partida, crédito persistido y métricas", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Mamba\s*Reflex/i })).toBeVisible();
  await login(page, "jugador", "reflejos-demo");
  await expect(page.getByRole("button", { name: "Administración" })).toHaveCount(0);
  await page.getByRole("button", { name: "Catálogo" }).click();
  await page.getByRole("button", { name: "Ver juego" }).click();
  await page.getByRole("button", { name: "Iniciar partida", exact: true }).click();
  for (let round = 1; round <= 5; round++) {
    await expect(page.getByRole("status")).toContainText(`Ronda ${round} de 5`);
    const status = await page.getByRole("status").innerText();
    const tile = status.match(/casilla (\d)/)?.[1];
    expect(tile).toBeDefined();
    // Allow a human-scale reaction interval before answering.
    await new Promise(resolve => setTimeout(resolve, 200));
    await page.getByRole("button", { name: `Casilla ${tile}`, exact: true }).click();
  }
  await expect(page.getByRole("status")).toHaveText(/Resultado: [1-9]\d* puntos · \+5 créditos/);
  await page.getByRole("button", { name: "Ver historial de créditos" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "+5 · partida completada" }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Perfil" })).toBeVisible();
  await page.getByRole("button", { name: "Créditos", exact: true }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "partida completada" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Perfil" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await login(page, "admin", "panel-demo");
  await page.getByRole("button", { name: "Administración" }).click();
  await expect(page.getByText("Partidas completadas")).toBeVisible();
});
