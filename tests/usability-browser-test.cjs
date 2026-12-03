const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const errors = [];
  try {
    const url = process.env.PIXEL_URL || "http://localhost:3000";
    const page = await browser.newPage({
      viewport: { width: 1400, height: 1000 },
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      navigator.storage.estimate = async () => ({
        usage: 85 * 1024 * 1024,
        quota: 100 * 1024 * 1024,
      });
    });
    async function boot(p = page) {
      await p.goto(url);
      await p.locator("#start").click();
      await p.locator("#system").waitFor({ state: "visible" });
    }
    async function open(id, p = page) {
      await p.locator("#menu-toggle").click();
      await p
        .locator("#app-list")
        .getByRole("button", {
          name: {
            settings: "Configurações",
            studio: "Pixel Studio",
            solitaire: "Paciência",
          }[id],
          exact: true,
        })
        .click();
    }
    await boot();
    await page
      .locator(".tour-invitation")
      .getByRole("button", { name: "Conhecer o Pixel.OI", exact: true })
      .click();
    const tour = page.getByRole("dialog", { name: "Sua área de trabalho" });
    await tour.waitFor();
    assert.equal(
      await page.locator("#workspace").evaluate((e) => e.inert),
      true,
    );
    await page.keyboard.press("Shift+Tab");
    assert.equal(
      await page.evaluate(() =>
        document.activeElement.getAttribute("aria-label"),
      ),
      "Pular passeio",
    );
    await page.getByRole("button", { name: "Próximo", exact: true }).click();
    await page.getByRole("button", { name: "Anterior", exact: true }).click();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".tour-overlay").count(), 0);
    assert.equal(
      await page.locator("#workspace").evaluate((e) => e.inert),
      false,
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("pixel-oi:tour-seen")),
      "true",
    );
    assert.equal(
      await page.evaluate(
        async () =>
          (await import("./js/shared/notifications.js"))
            .getNotifications()
            .filter((n) => n.appId === "settings").length,
      ),
      1,
    );
    await open("settings");
    const settings = page.locator(".settings-app");
    await settings
      .locator(".storage-description")
      .filter({ hasText: "perto do limite" })
      .waitFor();
    assert.equal(
      await settings.locator("progress").getAttribute("value"),
      "0.85",
    );
    await settings
      .getByLabel("Tamanho dos textos", { exact: true })
      .selectOption("18");
    await settings.getByLabel("Alto contraste", { exact: true }).check();
    await settings.getByLabel("Reduzir animações", { exact: true }).check();
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).fontSize,
      ),
      "18px",
    );
    assert.equal(
      await page.evaluate(
        () =>
          getComputedStyle(document.querySelector("#taskbar"))
            .transitionDuration,
      ),
      "1e-06s",
    );
    await settings
      .getByRole("button", { name: "Conhecer o Pixel.OI", exact: true })
      .click();
    for (let i = 0; i < 4; i++)
      await page.getByRole("button", { name: "Próximo", exact: true }).click();
    await page.getByRole("button", { name: "Concluir", exact: true }).click();
    await boot();
    assert.equal(await page.locator(".tour-invitation").count(), 0);
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.highContrast),
      "true",
    );
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).fontSize,
      ),
      "18px",
    );
    await open("settings");
    await page.setViewportSize({ width: 390, height: 844 });
    await settings
      .getByLabel("Tamanho dos textos", { exact: true })
      .scrollIntoViewIfNeeded();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.screenshot({ path: "/workspace/work/usability-mobile.png" });
    assert.equal(
      await page.evaluate(
        () =>
          getComputedStyle(document.querySelector("#system")).backgroundImage,
      ),
      "none",
    );
    assert.equal(
      await page.evaluate(() => {
        const labels = [...document.querySelectorAll(".app-name")].map((e) =>
          e.getBoundingClientRect(),
        );
        return labels.every((a, i) =>
          labels.every(
            (b, j) =>
              i === j ||
              a.right <= b.left ||
              b.right <= a.left ||
              a.bottom <= b.top ||
              b.bottom <= a.top,
          ),
        );
      }),
      true,
    );

    await page.setViewportSize({ width: 1400, height: 1000 });
    await settings
      .getByLabel("Tamanho dos textos", { exact: true })
      .selectOption("14");
    await settings.getByLabel("Alto contraste", { exact: true }).uncheck();
    await settings.getByLabel("Reduzir animações", { exact: true }).uncheck();
    await open("studio");
    const studio = page.locator(".studio-app"),
      canvas = studio.locator("canvas");
    await studio
      .locator(".studio-message")
      .filter({ hasText: "Sua tela está pronta" })
      .waitFor();
    await studio.locator("#studio-color").fill("#ff626b");
    const project = () =>
      page.evaluate(async () => {
        const s = await import("./js/shared/studio-storage.js");
        await s.flushStudio();
        return s.loadStudioDraft();
      });
    async function point(x, y) {
      const b = await canvas.boundingBox();
      const n = Number(await canvas.getAttribute("width"));
      return {
        x: b.x + ((x + 0.5) * b.width) / n,
        y: b.y + ((y + 0.5) * b.height) / n,
      };
    }
    async function drag(x, y, tx, ty) {
      const a = await point(x, y),
        b = await point(tx, ty);
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move(b.x, b.y, { steps: 5 });
      await page.mouse.up();
    }
    await studio.getByRole("button", { name: "Linha", exact: true }).click();
    await drag(1, 1, 5, 3);
    assert.equal((await project()).pixels.filter(Boolean).length, 5);
    await studio.getByRole("button", { name: "Desfazer", exact: true }).click();
    assert.equal((await project()).pixels.filter(Boolean).length, 0);
    await studio
      .getByRole("button", { name: "Retângulo", exact: true })
      .click();
    await drag(1, 1, 5, 4);
    let drawn = await project();
    assert.equal(drawn.pixels.filter(Boolean).length, 14);
    assert.equal(drawn.pixels[2 * 32 + 2], null);
    await studio
      .getByRole("button", { name: "Espelhar horizontalmente", exact: true })
      .click();
    assert.equal((await project()).pixels[1 * 32 + 30], "#ff626b");
    await studio.getByRole("button", { name: "Desfazer", exact: true }).click();
    assert.deepEqual((await project()).pixels, drawn.pixels);
    await studio.locator("#studio-color").fill("#ffffff");
    await studio
      .getByRole("button", { name: "Conta-gotas", exact: true })
      .click();
    const p = await point(1, 1);
    await page.mouse.click(p.x, p.y);
    assert.equal(await studio.locator("#studio-color").inputValue(), "#ff626b");
    assert.equal(
      await studio
        .getByRole("button", { name: "Lápis", exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
    await studio.getByRole("button", { name: "Desfazer", exact: true }).click();
    await canvas.focus();
    await canvas.press("l");
    await canvas.press("Space");
    await canvas.press("ArrowRight");
    await canvas.press("ArrowRight");
    await canvas.press("ArrowDown");
    await canvas.press("Space");
    assert.equal((await project()).pixels.filter(Boolean).length, 3);
    await open("solitaire");
    await page.locator('[data-mode="2"]').click();
    await page.locator(".spider-stock").click();
    await page.waitForFunction(
      () =>
        document.querySelector(".spider-save-status")?.textContent ===
        "Partida salva neste navegador.",
    );
    await boot();
    await open("solitaire");
    const resume = page.getByRole("button", {
      name: "Continuar partida",
      exact: true,
    });
    await resume.waitFor();
    assert.match(
      await page.locator(".spider-resume-summary").textContent(),
      /0\/8 sequências/,
    );
    assert.equal(
      await resume.evaluate((e) => e === document.activeElement),
      true,
    );
    await page.locator('[data-mode="4"]').click();
    await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    await resume.click();
    assert.equal(await page.locator('[data-stat="moves"]').textContent(), "1");
    const fallback = await browser.newPage();
    fallback.on("pageerror", (e) => errors.push(e.message));
    await fallback.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error("blocked");
      };
      navigator.storage.estimate = async () => {
        throw new Error("unavailable");
      };
    });
    await boot(fallback);
    await open("settings", fallback);
    await fallback
      .locator(".storage-description")
      .filter({ hasText: "Não foi possível" })
      .waitFor();
    await fallback.getByLabel("Alto contraste", { exact: true }).check();
    assert.match(
      await fallback
        .locator(".accessibility-settings [role=status]")
        .textContent(),
      /sessão/,
    );
    await fallback.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(
      await fallback.evaluate(
        () =>
          getComputedStyle(document.querySelector("#taskbar"))
            .transitionDuration,
      ),
      "1e-06s",
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS usabilidade: passeio opcional e teclado, preferências persistentes, fonte/contraste/movimento, armazenamento/alerta/falhas, mobile, ferramentas Studio e Spider retomada sem perda.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
