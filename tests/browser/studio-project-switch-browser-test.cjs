const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
    await p.goto(process.env.PIXEL_URL || "http://localhost:3000");
    await p.locator("#start").click();
    await p.locator("#system").waitFor({ state: "visible" });
    await p.locator('.desktop-app[data-app="studio"]').click();
    const app = p.locator(".studio-app"),
      canvas = app.locator("canvas");
    await app
      .locator(".studio-message")
      .filter({ hasText: "Sua tela está pronta" })
      .waitFor();
    await app.locator("#studio-name").fill("Projeto salvo");
    await canvas.press("Space");
    await p.waitForFunction(
      () =>
        document.querySelector(".studio-save-state")?.textContent ===
        "Desenho salvo neste navegador.",
    );
    await app
      .getByRole("button", { name: "Novo desenho", exact: true })
      .click();
    await app
      .getByRole("button", { name: "Criar desenho", exact: true })
      .click();
    await app
      .locator(".studio-message")
      .filter({ hasText: "Nova tela transparente pronta" })
      .waitFor();
    await app.locator("#studio-name").fill("Outro projeto");
    await canvas.press("l");
    await canvas.press("Space");
    await canvas.press("ArrowRight");
    await app
      .getByRole("button", { name: "Meus projetos", exact: true })
      .click();
    await app
      .locator(".studio-library button")
      .filter({ hasText: "Projeto salvo" })
      .click();
    await p.waitForFunction(
      () => document.querySelector("#studio-name")?.value === "Projeto salvo",
    );
    const before = await canvas.evaluate((e) =>
      Array.from(e.getContext("2d").getImageData(0, 0, 32, 32).data),
    );
    await canvas.press("ArrowRight");
    await canvas.press("Space");
    const after = await canvas.evaluate((e) =>
      Array.from(e.getContext("2d").getImageData(0, 0, 32, 32).data),
    );
    assert.deepEqual(
      after,
      before,
      "Um início de linha do outro projeto não deve desenhar na arte reaberta",
    );
    console.log(
      "PASS troca de projeto: forma pendente descartada sem alterar arte reaberta.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
