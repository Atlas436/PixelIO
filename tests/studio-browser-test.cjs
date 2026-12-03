const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1400, height: 1000 },
      hasTouch: true,
      acceptDownloads: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const url = process.env.PIXEL_URL || "http://localhost:3000";
    async function boot() {
      await page.goto(url);
      await page.locator("#start").click();
      await page.locator("#system").waitFor({ state: "visible" });
      await page.locator('.desktop-app[data-app="studio"]').click();
      await page
        .locator(".studio-message")
        .filter({ hasText: "Sua tela está pronta" })
        .waitFor();
    }
    await boot();
    const app = page.locator(".studio-app"),
      canvas = app.locator("canvas");
    const pixel = (x, y) =>
      canvas.evaluate(
        (canvas, { x, y }) => [
          ...canvas.getContext("2d").getImageData(x, y, 1, 1).data,
        ],
        { x, y },
      );
    async function point(x, y) {
      const b = await canvas.boundingBox();
      return {
        x: b.x + ((x + 0.5) * b.width) / (await canvas.getAttribute("width")),
        y: b.y + ((y + 0.5) * b.height) / (await canvas.getAttribute("height")),
      };
    }
    async function click(x, y) {
      const at = await point(x, y);
      await page.mouse.click(at.x, at.y);
    }
    async function saved() {
      await page.waitForFunction(
        () =>
          document.querySelector(".studio-save-state")?.textContent ===
          "Desenho salvo neste navegador.",
      );
    }
    assert.deepEqual(await pixel(0, 0), [0, 0, 0, 0]);
    await app.locator("#studio-name").fill("Arte teste");
    await click(0, 0);
    assert.deepEqual(await pixel(0, 0), [148, 210, 212, 255]);
    const start = await point(1, 1),
      end = await point(7, 1);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y);
    await page.mouse.up();
    assert.deepEqual(await pixel(4, 1), [148, 210, 212, 255]);
    await app.getByRole("button", { name: "Desfazer", exact: true }).click();
    assert.equal((await pixel(4, 1))[3], 0);
    assert.equal((await pixel(0, 0))[3], 255);
    await app.getByRole("button", { name: "Refazer", exact: true }).click();
    assert.equal((await pixel(4, 1))[3], 255);
    await app.getByRole("button", { name: "Borracha", exact: true }).click();
    await click(0, 0);
    assert.equal((await pixel(0, 0))[3], 0);
    await canvas.press("Control+z");
    assert.equal((await pixel(0, 0))[3], 255);
    await app.getByRole("button", { name: "Lápis", exact: true }).click();
    await app
      .getByRole("button", { name: "Usar cor #ff626b", exact: true })
      .click();
    await canvas.focus();
    await canvas.press("ArrowRight");
    await canvas.press("Space");
    assert.deepEqual(await pixel(1, 0), [255, 98, 107, 255]);
    const download = page.waitForEvent("download");
    await app.getByRole("button", { name: "Baixar PNG", exact: true }).click();
    const file = await download;
    assert.equal(file.suggestedFilename(), "Arte teste.png");
    const bytes = await fs.readFile(await file.path());
    assert.equal(bytes.readUInt32BE(16), 32);
    assert.equal(bytes.readUInt32BE(20), 32);
    await app.locator("#studio-export-scale").selectOption("4");
    const largeDownload = page.waitForEvent("download");
    await app.getByRole("button", { name: "Baixar PNG", exact: true }).click();
    const largeBytes = await fs.readFile(await (await largeDownload).path());
    assert.equal(largeBytes.readUInt32BE(16), 128);
    await app.locator("#studio-export-scale").selectOption("1");

    await app
      .getByRole("button", { name: "Salvar na Galeria", exact: true })
      .click();
    await app
      .locator(".studio-message")
      .filter({ hasText: "Cópia PNG salva" })
      .waitFor();
    const png = await page.evaluate(async () => {
      const { listFiles } = await import("./js/shared/documents-store.js");
      const files = await listFiles();
      const file = files.find((file) => file.name === "Arte teste.png");
      const image = await createImageBitmap(file.blob);
      const c = document.createElement("canvas");
      c.width = c.height = image.width;
      c.getContext("2d").drawImage(image, 0, 0);
      image.close();
      return {
        type: file.type,
        width: c.width,
        first: [...c.getContext("2d").getImageData(0, 0, 1, 1).data],
        empty: [...c.getContext("2d").getImageData(10, 10, 1, 1).data],
      };
    });
    assert.equal(png.type, "image/png");
    assert.equal(png.width, 32);
    assert.deepEqual(png.first, [148, 210, 212, 255]);
    assert.deepEqual(png.empty, [0, 0, 0, 0]);
    await saved();
    await boot();
    assert.equal(await app.locator("#studio-name").inputValue(), "Arte teste");
    assert.deepEqual(await pixel(1, 0), [255, 98, 107, 255]);
    await app.locator("#studio-size").selectOption("16");
    await app
      .getByRole("button", { name: "Novo desenho", exact: true })
      .click();
    await app
      .locator(".document-dialog")
      .getByRole("button", { name: "Cancelar", exact: true })
      .click();
    assert.equal(await canvas.getAttribute("width"), "32");
    await app
      .getByRole("button", { name: "Novo desenho", exact: true })
      .click();
    await app
      .locator(".document-dialog")
      .getByRole("button", { name: "Criar desenho", exact: true })
      .click();
    assert.equal(await canvas.getAttribute("width"), "16");
    await app.getByRole("button", { name: "Preencher", exact: true }).click();
    await click(0, 0);
    assert.equal((await pixel(15, 15))[3], 255);
    await app
      .getByRole("button", { name: "Limpar desenho", exact: true })
      .click();
    await app
      .locator(".document-dialog")
      .getByRole("button", { name: "Limpar desenho", exact: true })
      .click();
    assert.equal((await pixel(15, 15))[3], 0);
    await app.getByRole("button", { name: "Desfazer", exact: true }).click();
    assert.equal((await pixel(15, 15))[3], 255);
    await page.screenshot({ path: "/workspace/work/studio-desktop.png" });
    await saved();
    await page.setViewportSize({ width: 360, height: 740 });
    await app.locator("#studio-zoom").selectOption("4");
    await app.getByRole("button", { name: "Lápis", exact: true }).click();
    await canvas.tap({ position: { x: 6, y: 6 } });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      360,
    );
    await page.screenshot({ path: "/workspace/work/studio-mobile.png" });
    await saved();
    await app.locator("#studio-name").fill("Continuar depois");
    await page
      .getByRole("button", { name: "Fechar Pixel Studio", exact: true })
      .click();
    await page.locator('.desktop-app[data-app="studio"]').click();
    await app
      .locator(".studio-message")
      .filter({ hasText: "Sua tela está pronta" })
      .waitFor();
    assert.equal(
      await app.locator("#studio-name").inputValue(),
      "Continuar depois",
    );
    await saved();
    const blocked = await browser.newPage();
    await blocked.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        throw new Error("blocked");
      };
    });
    await blocked.goto(url);
    await blocked.locator("#start").click();
    await blocked.locator("#system").waitFor({ state: "visible" });
    await blocked.locator('.desktop-app[data-app="studio"]').click();
    await blocked
      .locator(".studio-message")
      .filter({ hasText: "Sua tela está pronta" })
      .waitFor();
    await blocked.locator("canvas").press("Space");
    await blocked.waitForFunction(() =>
      document
        .querySelector(".studio-save-state")
        ?.textContent.includes("Não foi possível salvar"),
    );
    assert.equal(
      await blocked
        .locator("canvas")
        .evaluate((c) => c.getContext("2d").getImageData(0, 0, 1, 1).data[3]),
      255,
    );
    const rescueDownload = blocked.waitForEvent("download");
    await blocked
      .getByRole("button", { name: "Baixar PNG", exact: true })
      .click();
    assert.equal(
      (await fs.readFile(await (await rescueDownload).path())).readUInt32BE(16),
      32,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS Studio: traços contínuos, borracha, teclado, desfazer/refazer, PNG transparente, cópia na Galeria, persistência, confirmações, preenchimento, toque e armazenamento bloqueado.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
