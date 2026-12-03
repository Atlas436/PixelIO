import test from "node:test";
import assert from "node:assert/strict";
import { StudioDrawing } from "../../js/shared/studio-model.js";
import { storageSummary } from "../../js/shared/storage-usage.js";
import { validAccessibility } from "../../js/shared/accessibility.js";
const drawing = () =>
  new StudioDrawing({
    version: 1,
    name: "Teste",
    size: 16,
    pixels: Array(256).fill(null),
  });
test("retângulo respeita contorno, direções e histórico", () => {
  const d = drawing();
  d.begin();
  d.rectangle({ x: 5, y: 4 }, { x: 2, y: 1 }, "#94d2d480");
  d.commit();
  assert.equal(d.project.pixels.filter(Boolean).length, 12);
  assert.equal(d.project.pixels[2 * 16 + 3], null);
  assert.equal(d.project.pixels[4 * 16 + 5], "#94d2d480");
  d.undo();
  assert.equal(d.project.pixels.filter(Boolean).length, 0);
  d.redo();
  assert.equal(d.project.pixels.filter(Boolean).length, 12);
});
test("espelhar preserva pixels, alpha e histórico nos dois eixos", () => {
  const d = drawing();
  d.set(1, 2, "#12345680");
  d.begin();
  d.mirror("horizontal");
  d.commit();
  assert.equal(d.project.pixels[2 * 16 + 14], "#12345680");
  d.undo();
  assert.equal(d.project.pixels[2 * 16 + 1], "#12345680");
  d.begin();
  d.mirror("vertical");
  d.commit();
  assert.equal(d.project.pixels[13 * 16 + 1], "#12345680");
  assert.equal(d.project.pixels.filter(Boolean).length, 1);
  assert.throws(() => d.mirror("invalid"));
});
test("armazenamento distingue indisponibilidade, uso normal e limite", () => {
  assert.equal(storageSummary(undefined), null);
  assert.equal(storageSummary({ usage: 3, quota: 0 }), null);
  assert.equal(storageSummary({ usage: NaN, quota: 100 }), null);
  assert.equal(storageSummary({ usage: 79, quota: 100 }).nearLimit, false);
  assert.equal(storageSummary({ usage: 80, quota: 100 }).nearLimit, true);
  assert.equal(storageSummary({ usage: 110, quota: 100 }).ratio, 1);
});
test("preferências aceitam apenas tamanhos e opções conhecidos", () => {
  assert.ok(
    validAccessibility({
      textSize: 18,
      highContrast: true,
      reduceMotion: false,
    }),
  );
  assert.ok(
    !validAccessibility({
      textSize: 100,
      highContrast: true,
      reduceMotion: false,
    }),
  );
  assert.ok(
    !validAccessibility({
      textSize: 14,
      highContrast: "true",
      reduceMotion: false,
    }),
  );
});
