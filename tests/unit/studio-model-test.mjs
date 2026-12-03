import test from "node:test";
import assert from "node:assert/strict";
import {
  StudioDrawing,
  validStudioProject,
} from "../../js/shared/studio-model.js";
const small = () =>
  new StudioDrawing({
    version: 1,
    name: "Teste",
    size: 16,
    pixels: Array(256).fill(null),
  });
test("traço contínuo, borracha, desfazer/refazer e ações vazias", () => {
  const drawing = small();
  drawing.begin();
  drawing.line({ x: 0, y: 0 }, { x: 15, y: 15 }, "#ff0000");
  assert.equal(drawing.commit(), true);
  assert.equal(drawing.undoStack.length, 1);
  assert.equal(drawing.project.pixels.filter(Boolean).length, 16);
  drawing.undo();
  assert.equal(drawing.project.pixels.filter(Boolean).length, 0);
  drawing.redo();
  assert.equal(drawing.project.pixels.filter(Boolean).length, 16);
  drawing.begin();
  drawing.set(0, 0, null);
  drawing.commit();
  assert.equal(drawing.project.pixels[0], null);
  drawing.undo();
  assert.equal(drawing.project.pixels[0], "#ff0000");
  drawing.begin();
  assert.equal(drawing.commit(), false);
  assert.equal(drawing.redoStack.length, 1);
  drawing.begin();
  drawing.set(2, 0, "#00ff00");
  drawing.commit();
  assert.equal(drawing.redoStack.length, 0);
});
test("preenchimento respeita contornos e não estoura a pilha", () => {
  const drawing = small();
  drawing.begin();
  drawing.line({ x: 8, y: 0 }, { x: 8, y: 15 }, "#000000");
  drawing.fill(0, 0, "#ffffff");
  drawing.commit();
  assert.equal(drawing.project.pixels[0], "#ffffff");
  assert.equal(drawing.project.pixels[9], null);
  assert.equal(drawing.project.pixels[8], "#000000");
  drawing.begin();
  drawing.fill(-1, 0, "#ff0000");
  assert.equal(drawing.commit(), false);
  const big = new StudioDrawing({
    version: 1,
    name: "Grande",
    size: 64,
    pixels: Array(4096).fill(null),
  });
  big.begin();
  big.fill(0, 0, "#000000");
  big.commit();
  assert.ok(big.project.pixels.every((v) => v === "#000000"));
});
test("validação e cópias independentes protegem os projetos", () => {
  const drawing = small(),
    copy = drawing.snapshot();
  copy.pixels[0] = "#ffffff";
  assert.equal(drawing.project.pixels[0], null);
  for (const value of [
    { ...copy, size: 17 },
    { ...copy, pixels: Array(256) },
    { ...copy, pixels: Array(256).fill("<script>") },
    { ...copy, name: "x".repeat(81) },
    { ...copy, version: 2 },
  ])
    assert.equal(validStudioProject(value), false);
});
