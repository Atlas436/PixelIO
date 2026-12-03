const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const url = process.env.PIXEL_URL || "http://localhost:3000";
    const errors = [];
    async function newPage() {
      const p = await browser.newPage({
        viewport: { width: 1400, height: 1000 },
        acceptDownloads: true,
      });
      p.on("pageerror", (e) => errors.push(e.message));
      return p;
    }
    async function boot(page) {
      await page.goto(url);
      await page.locator("#start").click();
      await page.locator("#system").waitFor({ state: "visible" });
    }
    async function open(page, name) {
      await page.locator("#menu-toggle").click();
      await page
        .locator("#app-list")
        .getByRole("button", { name, exact: true })
        .click();
    }
    async function studioSaved(page) {
      await page.waitForFunction(
        () =>
          document.querySelector(".studio-save-state")?.textContent ===
          "Desenho salvo neste navegador.",
      );
    }
    const page = await newPage();
    await boot(page);
    await open(page, "Notas");
    const notes = page.locator(".notes-app");
    await notes.getByRole("button", { name: "Nova nota", exact: true }).click();
    await notes.locator("#note-title").fill("Nota formatada");
    await notes.locator("#note-body").fill("forte");
    await notes
      .locator("#note-body")
      .evaluate((e) => e.setSelectionRange(0, e.value.length));
    await notes.getByRole("button", { name: "Negrito", exact: true }).click();
    assert.equal(await notes.locator("#note-body").inputValue(), "**forte**");
    await notes
      .getByRole("button", { name: "Visualizar nota", exact: true })
      .click();
    assert.equal(
      await notes.locator(".note-preview strong").textContent(),
      "forte",
    );
    await notes
      .getByRole("button", { name: "Visualizar nota", exact: true })
      .click();
    await notes
      .locator("#note-body")
      .fill(
        "# Título\n\n**forte**\n\n- Um\n- Dois\n\n<img src=x onerror=alert(1)>",
      );
    await notes
      .getByRole("button", { name: "Visualizar nota", exact: true })
      .click();
    assert.equal(
      await notes.locator(".note-preview h2").textContent(),
      "Título",
    );
    assert.equal(await notes.locator(".note-preview li").count(), 2);
    assert.equal(await notes.locator(".note-preview img").count(), 0);
    const pngFile = {
      name: "Imagem.png",
      mimeType: "image/png",
      buffer: await fs.readFile("assets/icones/galeria.png"),
    };
    await notes.locator("input[type=file]").setInputFiles(pngFile);
    await notes.locator(".note-images figure").waitFor();
    await notes
      .getByRole("button", { name: "Salvar agora", exact: true })
      .click();
    const data = await page.evaluate(async () => {
      const s = await import("./js/shared/documents-store.js");
      const folder = await s.createFolder("Pasta original");
      const f = await s.addFile(
        new Blob(["Conteúdo intacto"], { type: "text/plain" }),
        "restaurar.txt",
        { parentId: folder.id },
      );
      const trash = await s.addFile(new Blob(["Na lixeira"]), "apagado.txt");
      await s.removeFile(trash.id);
      return { folder: folder.id, file: f.id, trash: trash.id };
    });
    await open(page, "Arquivos");
    const files = page.locator(".files-app");
    await files.locator(`[data-folder-id="${data.folder}"]`).dblclick();
    await files.locator(`[data-file-id="${data.file}"]`).click();
    await files
      .getByRole("button", { name: "Excluir arquivo", exact: true })
      .click();
    await files
      .locator(".document-dialog")
      .getByRole("button", { name: "Excluir", exact: true })
      .click();
    await files
      .getByRole("button", { name: "Abrir Lixeira", exact: true })
      .click();
    await files
      .getByRole("button", { name: "Restaurar restaurar.txt", exact: true })
      .click();
    await files.locator(`[data-file-id="${data.file}"]`).waitFor();
    assert.equal(
      await page.evaluate(async (id) => {
        const s = await import("./js/shared/documents-store.js");
        return (await s.listFiles()).find((f) => f.id === id).parentId;
      }, data.file),
      data.folder,
    );
    // Permanência da biblioteca e importação com alpha parcial.
    await open(page, "Pixel Studio");
    const studio = page.locator(".studio-app");
    await studio
      .locator(".studio-message")
      .filter({ hasText: "Sua tela está pronta" })
      .waitFor();
    await studio.locator("#studio-name").fill("Projeto A");
    await studio.locator("canvas").press("Space");
    await studioSaved(page);
    await studio
      .getByRole("button", { name: "Novo desenho", exact: true })
      .click();
    await studio
      .locator(".document-dialog")
      .getByRole("button", { name: "Criar desenho", exact: true })
      .click();
    await studio.locator("#studio-name").fill("Projeto B");
    await studio.locator("canvas").press("Space");
    await studioSaved(page);
    await studio
      .getByRole("button", { name: "Meus projetos", exact: true })
      .click();
    await studio.locator(".studio-library [data-project-id]").first().waitFor();
    assert.equal(
      await studio.locator(".studio-library [data-project-id]").count(),
      2,
    );
    await studio
      .locator(".studio-library button")
      .filter({ hasText: "Projeto A" })
      .click();
    await page.waitForFunction(
      () => document.querySelector("#studio-name")?.value === "Projeto A",
    );
    assert.equal(
      await studio.locator("#studio-name").inputValue(),
      "Projeto A",
    );
    const base64 = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = c.height = 16;
      c.getContext("2d").fillStyle = "rgba(255,0,0,0.5)";
      c.getContext("2d").fillRect(0, 0, 1, 1);
      return c.toDataURL("image/png").split(",")[1];
    });
    await studio
      .getByLabel("PNG para importar", { exact: true })
      .setInputFiles({
        name: "Transparente.png",
        mimeType: "image/png",
        buffer: Buffer.from(base64, "base64"),
      });
    await studio
      .locator(".studio-message")
      .filter({ hasText: "PNG importado" })
      .waitFor();
    assert.equal(await studio.locator("canvas").getAttribute("width"), "16");
    assert.equal(
      await studio
        .locator("canvas")
        .evaluate((c) => c.getContext("2d").getImageData(0, 0, 1, 1).data[3]),
      128,
    );
    await studioSaved(page);
    await studio
      .getByRole("button", { name: "Meus projetos", exact: true })
      .click();
    await studio.locator(".studio-library [data-project-id]").first().waitFor();
    assert.equal(
      await studio.locator(".studio-library [data-project-id]").count(),
      3,
    );
    await studio
      .getByRole("button", { name: "Fechar projetos", exact: true })
      .click();
    await studio
      .getByRole("button", { name: "Salvar na Galeria", exact: true })
      .click();
    await studio
      .locator(".studio-message")
      .filter({ hasText: "Cópia PNG salva" })
      .waitFor();
    await open(page, "Galeria");
    const gallery = page.locator(".gallery-app");
    await gallery.locator("[data-image-id]").first().click();
    await gallery
      .getByRole("button", { name: "Excluir imagem", exact: true })
      .click();
    await gallery
      .locator(".document-dialog")
      .getByRole("button", { name: "Excluir", exact: true })
      .click();
    await gallery
      .getByRole("button", { name: "Abrir Lixeira", exact: true })
      .click();
    await gallery
      .getByRole("button", { name: "Restaurar Transparente.png", exact: true })
      .click();
    await gallery.locator("[data-image-id]").waitFor();
    await open(page, "Música");
    const music = page.locator(".music-app");
    await music.getByRole("tab", { name: "YouTube", exact: true }).click();
    await music
      .locator("#music-link-youtube")
      .fill("https://youtu.be/dQw4w9WgXcQ");
    await music
      .getByLabel("Nome do link YouTube", { exact: true })
      .fill("Minha música");
    await music
      .getByRole("button", { name: "Guardar link do YouTube", exact: true })
      .click();
    await music
      .getByRole("button", { name: "Abrir link Minha música", exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Fechar Música", exact: true })
      .click();
    await open(page, "Música");
    await music.getByRole("tab", { name: "YouTube", exact: true }).click();
    await music
      .getByRole("button", { name: "Abrir link Minha música", exact: true })
      .waitFor();
    await open(page, "Paciência");
    await page.locator('[data-mode="2"]').click();
    await page.locator(".spider-stock").click();
    await page.waitForFunction(
      () =>
        document.querySelector(".spider-save-status").textContent ===
        "Partida salva neste navegador.",
    );
    await open(page, "Configurações");
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Exportar backup", exact: true })
      .click();
    const backupDownload = await download;
    const backupBytes = await fs.readFile(await backupDownload.path()),
      json = JSON.parse(backupBytes.toString());
    assert.equal(json.format, "pixel-oi-backup");
    assert.equal(json.data.notes.length, 1);
    assert.equal(json.data.notes[0].images[0].blob.$pixelBlob, 1);
    assert.equal(json.data.spider.state.moves, 1);
    assert.equal(json.data.music.length, 1);
    assert.ok(json.data.files.some((f) => f.deletedAt));
    await page
      .locator(".backup-overlay")
      .getByRole("button", { name: "Voltar", exact: true })
      .click();
    // Restaura em outro perfil que já tem dados: cópias novas não apagam os anteriores.
    const target = await newPage();
    await boot(target);
    await target.evaluate(async () => {
      const s = await import("./js/shared/documents-store.js");
      await s.saveNote({
        id: "anterior",
        title: "Antes",
        body: "Não perder",
        createdAt: 1,
        updatedAt: 1,
      });
      await s.addFile(
        new Blob(["Original"], { type: "text/plain" }),
        "anterior.txt",
      );
    });
    await open(target, "Pixel Studio");
    const targetStudio = target.locator(".studio-app");
    await targetStudio
      .locator(".studio-message")
      .filter({ hasText: "Sua tela está pronta" })
      .waitFor();
    await targetStudio.locator("#studio-name").fill("Arte anterior");
    await targetStudio.locator("canvas").press("Space");
    await studioSaved(target);
    async function importFile(bytes) {
      await open(target, "Configurações");
      await target.locator(".backup-settings input[type=file]").setInputFiles({
        name: "backup.json",
        mimeType: "application/json",
        buffer: bytes,
      });
    }
    await importFile(backupBytes);
    await target
      .locator(".backup-overlay")
      .getByRole("button", { name: "Confirmar restauração", exact: true })
      .click();
    await target
      .locator(".backup-overlay p")
      .filter({ hasText: "Backup restaurado" })
      .waitFor();
    await target
      .locator(".backup-overlay")
      .getByRole("button", { name: "Recarregar Pixel.OI", exact: true })
      .click();
    await target.locator("#start").click();
    await target.locator("#system").waitFor({ state: "visible" });
    const restored = await target.evaluate(async () => {
      const s = await import("./js/shared/documents-store.js"),
        studio = await import("./js/shared/studio-storage.js"),
        game = await import("./js/shared/spider-storage.js"),
        music = await import("./js/shared/music-library.js");
      const notes = await s.listNotes(),
        files = await s.listFiles(),
        trash = await s.listTrashedFiles();
      await studio.loadStudioDraft();
      return {
        old: notes.find((n) => n.id === "anterior").body,
        notes: notes.length,
        body: notes.find((n) => n.title === "Nota formatada").body,
        imageType: notes.find((n) => n.title === "Nota formatada").images[0]
          .blob.type,
        oldFile: await files.find((f) => f.name === "anterior.txt").blob.text(),
        importedFile: await files
          .find((f) => f.name === "restaurar.txt")
          .blob.text(),
        trash: trash.map((f) => f.name),
        projects: (await studio.listStudioProjects()).map((p) => p.name),
        current: (await studio.loadStudioDraft()).name,
        moves: (await game.loadSpiderRecord()).state.moves,
        music: music.getMusicLibrary().map((m) => m.title),
      };
    });
    assert.equal(restored.old, "Não perder");
    assert.equal(restored.notes, 2);
    assert.match(restored.body, /\*\*forte\*\*/);
    assert.equal(restored.imageType, "image/png");
    assert.equal(restored.oldFile, "Original");
    assert.equal(restored.importedFile, "Conteúdo intacto");
    assert.ok(restored.trash.includes("apagado.txt"));
    assert.ok(restored.projects.includes("Arte anterior"));
    assert.ok(restored.projects.includes("Projeto A"));
    assert.equal(restored.current, "Transparente");
    assert.equal(restored.moves, 1);
    assert.deepEqual(restored.music, ["Minha música"]);
    assert.match(json.checksum, /^[a-f0-9]{64}$/);
    const changed = structuredClone(json);
    changed.data.notes[0].title = "Alteração sem atualizar integridade";
    assert.match(
      await target.evaluate(async (value) => {
        const { parseBackup } = await import("./js/shared/backup.js");
        try {
          await parseBackup(new Blob([JSON.stringify(value)]));
          return "Aceitou indevidamente";
        } catch (error) {
          return error.message;
        }
      }, changed),
      /alterados ou estão incompletos/,
    );
    // O arquivo incorreto não escreve nada.
    const corrupt = structuredClone(json);
    corrupt.data.notes[0].images[0].blob.data = "!";
    await importFile(Buffer.from(JSON.stringify(corrupt)));
    await target
      .locator(".backup-overlay p")
      .filter({ hasText: "inválido" })
      .waitFor();
    assert.equal(
      await target
        .locator(".backup-overlay")
        .getByRole("button", { name: "Confirmar restauração", exact: true })
        .count(),
      0,
    );
    await target
      .locator(".backup-overlay")
      .getByRole("button", { name: "Voltar", exact: true })
      .click();
    const before = await target.evaluate(async () => {
      const s = await import("./js/shared/documents-store.js");
      return {
        notes: (await s.listNotes()).length,
        files: (await s.listFiles()).length,
      };
    });
    // Uma falha no segundo banco desfaz as novas notas/arquivos do primeiro.
    await target.evaluate(() => {
      const original = IDBObjectStore.prototype.put;
      let once = true;
      IDBObjectStore.prototype.put = function (...args) {
        if (once && this.transaction.db.name === "pixel-oi-studio") {
          once = false;
          throw new Error("Falha simulada");
        }
        return original.apply(this, args);
      };
    });
    await target.locator(".backup-settings input[type=file]").setInputFiles({
      name: "backup.json",
      mimeType: "application/json",
      buffer: backupBytes,
    });
    await target
      .locator(".backup-overlay")
      .getByRole("button", { name: "Confirmar restauração", exact: true })
      .click();
    await target
      .locator(".backup-overlay p")
      .filter({ hasText: "alterações foram desfeitas" })
      .waitFor();
    const after = await target.evaluate(async () => {
      const s = await import("./js/shared/documents-store.js");
      return {
        notes: (await s.listNotes()).length,
        files: (await s.listFiles()).length,
      };
    });
    assert.deepEqual(after, before);
    await target
      .locator(".backup-overlay")
      .getByRole("button", { name: "Voltar", exact: true })
      .click();
    await target.setViewportSize({ width: 360, height: 740 });
    await open(target, "Configurações");
    await target.locator(".backup-settings").scrollIntoViewIfNeeded();
    assert.equal(
      await target.evaluate(() => document.documentElement.scrollWidth),
      360,
    );
    await target.screenshot({ path: "/workspace/work/backup-mobile.png" });
    assert.deepEqual(errors, []);
    console.log(
      "PASS melhorias: notas formatadas seguras, lixeira compartilhada, projetos Studio/PNG alpha, links salvos, backup completo em outro perfil, cópias preservadas, arquivo inválido recusado e rollback em falha.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
