import test from "node:test";
import assert from "node:assert/strict";
import { formatNoteHtml } from "../../js/shared/note-format.js";
import { validateMusicItems } from "../../js/shared/music-library.js";
import { validStudioProject } from "../../js/shared/studio-model.js";
test("notas formatadas só produzem marcação segura", () => {
  const html = formatNoteHtml(
    "# Título\n\n**Forte**\n\n- Um\n- Dois\n\n<img src=x onerror=alert(1)>",
  );
  assert.match(html, /<h2>Título<\/h2>/);
  assert.match(html, /<strong>Forte<\/strong>/);
  assert.match(html, /<ul><li>Um<\/li><li>Dois<\/li><\/ul>/);
  assert.ok(!html.includes("<img"));
  assert.match(html, /&lt;img/);
});
test("links salvos só aceitam os serviços conhecidos", () => {
  assert.equal(
    validateMusicItems([
      {
        provider: "youtube",
        url: "https://youtu.be/dQw4w9WgXcQ",
        title: "Teste",
      },
    ])[0].url,
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  );
  for (const url of [
    "javascript:alert(1)",
    "https://example.com/watch?v=dQw4w9WgXcQ",
  ])
    assert.throws(() =>
      validateMusicItems([{ provider: "youtube", url, title: "Teste" }]),
    );
});
test("projetos novos preservam transparência parcial sem invalidar os antigos", () => {
  assert.ok(
    validStudioProject({
      version: 1,
      name: "PNG",
      size: 16,
      pixels: Array(256).fill("#ff000080"),
    }),
  );
  assert.ok(
    validStudioProject({
      version: 1,
      name: "Legado",
      size: 16,
      pixels: Array(256).fill(null),
    }),
  );
});
