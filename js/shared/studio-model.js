export const studioSizes = [16, 32, 64];
export const isStudioColor = (value) =>
  value === null ||
  (typeof value === "string" && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value));
export function validStudioProject(value) {
  return (
    value?.version === 1 &&
    studioSizes.includes(value.size) &&
    typeof value.name === "string" &&
    value.name.length <= 80 &&
    Array.isArray(value.pixels) &&
    value.pixels.length === value.size ** 2 &&
    Array.from(value.pixels).every(isStudioColor)
  );
}
export class StudioDrawing {
  constructor(
    project = {
      version: 1,
      name: "Meu desenho",
      size: 32,
      pixels: Array(1024).fill(null),
    },
  ) {
    if (!validStudioProject(project))
      throw new Error("O desenho salvo não é válido.");
    this.project = structuredClone(project);
    this.undoStack = [];
    this.redoStack = [];
    this.before = null;
  }
  snapshot() {
    return structuredClone(this.project);
  }
  begin() {
    if (!this.before) this.before = [...this.project.pixels];
  }
  commit() {
    if (!this.before) return false;
    const before = this.before;
    this.before = null;
    if (before.every((pixel, index) => pixel === this.project.pixels[index]))
      return false;
    this.undoStack.push(before);
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.redoStack = [];
    return true;
  }
  contains(x, y) {
    return (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      x >= 0 &&
      y >= 0 &&
      x < this.project.size &&
      y < this.project.size
    );
  }
  set(x, y, color) {
    if (!isStudioColor(color)) throw new Error("Cor inválida.");
    if (!this.contains(x, y)) return;
    this.project.pixels[y * this.project.size + x] = color;
  }
  line(from, to, color) {
    if (!this.contains(from.x, from.y) || !this.contains(to.x, to.y)) return;
    let { x, y } = from;
    const dx = Math.abs(to.x - x),
      dy = -Math.abs(to.y - y),
      sx = x < to.x ? 1 : -1,
      sy = y < to.y ? 1 : -1;
    let error = dx + dy;
    while (true) {
      this.set(x, y, color);
      if (x === to.x && y === to.y) break;
      const step = 2 * error;
      if (step >= dy) {
        error += dy;
        x += sx;
      }
      if (step <= dx) {
        error += dx;
        y += sy;
      }
    }
  }
  fill(x, y, color) {
    if (!this.contains(x, y)) return;
    if (!isStudioColor(color)) throw new Error("Cor inválida.");
    const { size, pixels } = this.project,
      target = pixels[y * size + x];
    if (target === undefined || target === color) return;
    const stack = [[x, y]];
    while (stack.length) {
      const [cx, cy] = stack.pop();
      if (
        cx < 0 ||
        cy < 0 ||
        cx >= size ||
        cy >= size ||
        pixels[cy * size + cx] !== target
      )
        continue;
      pixels[cy * size + cx] = color;
      stack.push([cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]);
    }
  }
  rectangle(from, to, color) {
    if (!this.contains(from.x, from.y) || !this.contains(to.x, to.y)) return;
    this.line(from, { x: to.x, y: from.y }, color);
    this.line({ x: to.x, y: from.y }, to, color);
    this.line(to, { x: from.x, y: to.y }, color);
    this.line({ x: from.x, y: to.y }, from, color);
  }
  mirror(axis) {
    if (!["horizontal", "vertical"].includes(axis))
      throw new Error("Eixo inválido.");
    const { size, pixels } = this.project;
    this.project.pixels = pixels.map((_, index) => {
      const x = index % size,
        y = Math.floor(index / size);
      return pixels[
        (axis === "vertical" ? size - 1 - y : y) * size +
          (axis === "horizontal" ? size - 1 - x : x)
      ];
    });
  }
  undo() {
    if (!this.undoStack.length) return false;
    this.redoStack.push([...this.project.pixels]);
    this.project.pixels = this.undoStack.pop();
    return true;
  }
  redo() {
    if (!this.redoStack.length) return false;
    this.undoStack.push([...this.project.pixels]);
    this.project.pixels = this.redoStack.pop();
    return true;
  }
}
