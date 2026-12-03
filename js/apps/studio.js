import { iconButton } from "../shared/assets.js";
import { StudioDrawing, studioSizes } from "../shared/studio-model.js";
import {
  loadStudioDraft,
  updateStudioDraft,
  flushStudio,
  subscribeStudio,
} from "../shared/studio-storage.js";
import { addFile, downloadDocument } from "../shared/documents-store.js";
import { createDocumentDialog } from "../shared/document-dialog.js";

export function createStudio() {
  const root = document.createElement("div");
  root.className = "studio-app document-app";
  root.innerHTML = `<div class="studio-shell"><header class="studio-heading"><p class="eyebrow">PIXEL.OI / STUDIO</p><h3>Do primeiro pixel à sua próxima ideia.</h3><p>Desenhe com mouse, toque ou teclado. Fundo transparente; salvamento local automático.</p></header><div class="studio-actions document-toolbar"></div><div class="studio-layout"><aside class="studio-tools"><label>Nome do desenho<input id="studio-name" maxlength="80" value="Meu desenho"></label><label>Nova tela<select id="studio-size"><option value="16">16 × 16</option><option value="32" selected>32 × 32</option><option value="64">64 × 64</option></select></label><div class="studio-tool-buttons" aria-label="Ferramentas"></div><label>Cor<input id="studio-color" type="color" value="#94d2d4"></label><div class="studio-palette" aria-label="Paleta de cores"></div><label>Zoom<select id="studio-zoom"><option value="4">4×</option><option value="8">8×</option><option value="12">12×</option><option value="16" selected>16×</option><option value="24">24×</option></select></label><label class="studio-grid-option"><input id="studio-grid" type="checkbox" checked> Mostrar grade</label><label>Exportação PNG<select id="studio-export-scale"><option value="1">Tamanho original (1×)</option><option value="4">Ampliado (4×)</option><option value="8">Ampliado (8×)</option></select></label><p class="studio-dimensions"></p></aside><div class="studio-workspace"><div class="studio-scroll"><div class="studio-surface"><canvas id="studio-canvas" tabindex="0" role="application" aria-label="Tela de desenho. Use setas para mover e Espaço para pintar." aria-describedby="studio-help"></canvas><div class="studio-grid" aria-hidden="true"></div><div class="studio-cursor" aria-hidden="true"></div></div></div><p class="studio-position" role="status"></p><p id="studio-help">P: lápis · B: borracha · F: preencher · Ctrl/Cmd + Z: desfazer · Ctrl/Cmd + Shift + Z: refazer. No teclado, setas movem e Espaço pinta.</p></div></div><p class="studio-message" role="status">Abrindo seu desenho…</p><p class="studio-save-state" role="status"></p></div>`;
  const shell = root.querySelector(".studio-shell"),
    dialog = createDocumentDialog(root, shell),
    canvas = root.querySelector("canvas"),
    ctx = canvas.getContext("2d"),
    surface = root.querySelector(".studio-surface"),
    color = root.querySelector("#studio-color"),
    name = root.querySelector("#studio-name"),
    size = root.querySelector("#studio-size"),
    zoom = root.querySelector("#studio-zoom"),
    grid = root.querySelector("#studio-grid"),
    exportScale = root.querySelector("#studio-export-scale");
  let drawing,
    disposed = false,
    tool = "pencil",
    stroke = null,
    cursor = { x: 0, y: 0 };
  const controls = [];
  const message = (text) => {
    if (!disposed) root.querySelector(".studio-message").textContent = text;
  };
  function action(
    icon,
    label,
    handler,
    host = root.querySelector(".studio-actions"),
  ) {
    const b = iconButton(icon, label, () => {
      finishStroke();
      Promise.resolve()
        .then(handler)
        .catch((error) => message(error.message));
    });
    b.append(document.createTextNode(label));
    host.append(b);
    controls.push(b);
    return b;
  }
  const fresh = action("adicionar", "Novo desenho", async () => {
    if (
      !(await dialog.confirm(
        "Começar novo desenho?",
        "O desenho atual será substituído pelo novo. Salve uma cópia na Galeria ou baixe um PNG antes de continuar.",
        "Criar desenho",
      )) ||
      disposed
    )
      return;
    drawing = new StudioDrawing({
      version: 1,
      name: "Meu desenho",
      size: Number(size.value),
      pixels: Array(Number(size.value) ** 2).fill(null),
    });
    name.value = drawing.project.name;
    cursor = { x: 0, y: 0 };
    changed();
    message("Nova tela transparente pronta.");
  });
  const undo = action("seta", "Desfazer", () => {
    if (drawing.undo()) changed();
  });
  const redo = action("seta", "Refazer", () => {
    if (drawing.redo()) changed();
  });
  redo.classList.add("studio-redo");
  const clear = action("excluir", "Limpar desenho", async () => {
    if (
      !(await dialog.confirm(
        "Limpar desenho?",
        "Os pixels serão apagados. Você poderá usar Desfazer para recuperá-los.",
        "Limpar desenho",
      )) ||
      disposed
    )
      return;
    drawing.begin();
    drawing.project.pixels.fill(null);
    if (drawing.commit()) changed();
  });
  action("salvar", "Salvar agora", async () => {
    updateStudioDraft(drawing.snapshot());
    await flushStudio();
  });
  const gallery = action("arquivo", "Salvar na Galeria", async () => {
    const project = drawing.snapshot(),
      scale = Number(exportScale.value);
    gallery.disabled = true;
    try {
      const blob = await png(project, scale);
      await addFile(blob, filename(project));
      message(
        "Cópia PNG salva na Galeria e em Arquivos. Novas edições não alteram essa cópia.",
      );
    } finally {
      if (!disposed) gallery.disabled = false;
    }
  });
  const download = action("download", "Baixar PNG", async () => {
    const project = drawing.snapshot(),
      blob = await png(project, Number(exportScale.value));
    if (!disposed) {
      downloadDocument({ name: filename(project), blob });
      message("PNG exportado. O desenho editável continua neste navegador.");
    }
  });
  function filename(project) {
    return `${(project.name.trim() || "Meu desenho").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")}.png`;
  }
  function paintTo(context, project) {
    context.clearRect(0, 0, project.size, project.size);
    project.pixels.forEach((pixel, index) => {
      if (pixel) {
        context.fillStyle = pixel;
        context.fillRect(
          index % project.size,
          Math.floor(index / project.size),
          1,
          1,
        );
      }
    });
  }
  function png(project, scale) {
    const source = document.createElement("canvas");
    source.width = source.height = project.size;
    paintTo(source.getContext("2d"), project);
    const output = document.createElement("canvas");
    output.width = output.height = project.size * scale;
    const context = output.getContext("2d");
    context.imageSmoothingEnabled = false;
    context.drawImage(source, 0, 0, output.width, output.height);
    return new Promise((resolve, reject) =>
      output.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(new Error("Não foi possível gerar o PNG.")),
        "image/png",
      ),
    );
  }
  function chooseTool(value) {
    tool = value;
    for (const b of root.querySelectorAll("[data-tool]"))
      b.setAttribute("aria-pressed", String(b.dataset.tool === tool));
  }
  for (const [value, label, icon] of [
    ["pencil", "Lápis", "editar"],
    ["eraser", "Borracha", "excluir"],
    ["fill", "Preencher", "colar"],
  ]) {
    const b = action(
      icon,
      label,
      () => chooseTool(value),
      root.querySelector(".studio-tool-buttons"),
    );
    b.dataset.tool = value;
  }
  const palette = [
    "#1f1833",
    "#94d2d4",
    "#63c2c9",
    "#4c93ad",
    "#f4f0fa",
    "#000000",
    "#ffffff",
    "#ff626b",
    "#ffa45b",
    "#ffe66d",
    "#87d98b",
    "#b990ed",
  ];
  for (const value of palette) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "studio-swatch";
    b.style.background = value;
    b.setAttribute("aria-label", `Usar cor ${value}`);
    b.onclick = () => {
      finishStroke();
      color.value = value;
      renderPalette();
    };
    root.querySelector(".studio-palette").append(b);
    controls.push(b);
  }
  function renderPalette() {
    for (const b of root.querySelectorAll(".studio-swatch"))
      b.setAttribute(
        "aria-pressed",
        String(b.getAttribute("aria-label") === `Usar cor ${color.value}`),
      );
  }
  function position() {
    const { size, pixels } = drawing.project;
    const pixel = pixels[cursor.y * size + cursor.x];
    root.querySelector(".studio-position").textContent =
      `Pixel ${cursor.x + 1}, ${cursor.y + 1} · ${pixel || "transparente"}`;
    const factor = Number(zoom.value);
    Object.assign(root.querySelector(".studio-cursor").style, {
      left: `${cursor.x * factor}px`,
      top: `${cursor.y * factor}px`,
      width: `${factor}px`,
      height: `${factor}px`,
    });
  }
  function render() {
    if (!drawing || disposed) return;
    const project = drawing.project;
    canvas.width = canvas.height = project.size;
    ctx.imageSmoothingEnabled = false;
    paintTo(ctx, project);
    surface.style.width =
      surface.style.height = `${project.size * Number(zoom.value)}px`;
    surface.style.setProperty("--studio-zoom", `${zoom.value}px`);
    root.querySelector(".studio-grid").hidden = !grid.checked;
    root.querySelector(".studio-dimensions").textContent =
      `${project.size} × ${project.size} pixels · PNG ${project.size * Number(exportScale.value)} × ${project.size * Number(exportScale.value)}`;
    undo.disabled = !drawing.undoStack.length;
    redo.disabled = !drawing.redoStack.length;
    position();
  }
  function changed() {
    updateStudioDraft(drawing.snapshot());
    render();
  }
  function finishStroke(event) {
    if (
      !stroke ||
      !drawing ||
      (event?.pointerId !== undefined && event.pointerId !== stroke.id)
    )
      return;
    const id = stroke.id;
    stroke = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    if (drawing.commit()) changed();
    else render();
  }
  function cell(event) {
    const rect = canvas.getBoundingClientRect(),
      n = drawing.project.size,
      x = Math.floor(((event.clientX - rect.left) / rect.width) * n),
      y = Math.floor(((event.clientY - rect.top) / rect.height) * n);
    return x >= 0 && y >= 0 && x < n && y < n ? { x, y } : null;
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (!drawing || stroke || event.button !== 0 || !event.isPrimary) return;
    const at = cell(event);
    if (!at) return;
    event.preventDefault();
    canvas.focus();
    cursor = at;
    drawing.begin();
    const ink = tool === "eraser" ? null : color.value;
    if (tool === "fill") {
      drawing.fill(at.x, at.y, ink);
      if (drawing.commit()) changed();
      else render();
      return;
    }
    stroke = { id: event.pointerId, last: at, ink };
    canvas.setPointerCapture(event.pointerId);
    drawing.set(at.x, at.y, ink);
    render();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drawing || !stroke || stroke.id !== event.pointerId) return;
    const at = cell(event);
    if (!at) {
      stroke.last = null;
      return;
    }
    cursor = at;
    if (stroke.last) drawing.line(stroke.last, at, stroke.ink);
    else drawing.set(at.x, at.y, stroke.ink);
    stroke.last = at;
    render();
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, finishStroke);
  canvas.addEventListener("keydown", (event) => {
    if (!drawing) return;
    finishStroke();
    if (
      event.key.startsWith("Arrow") &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      event.preventDefault();
      const n = drawing.project.size;
      cursor.x = Math.max(
        0,
        Math.min(
          n - 1,
          cursor.x +
            (event.key === "ArrowRight"
              ? 1
              : event.key === "ArrowLeft"
                ? -1
                : 0),
        ),
      );
      cursor.y = Math.max(
        0,
        Math.min(
          n - 1,
          cursor.y +
            (event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0),
        ),
      );
      position();
    }
    if (
      event.key === " " &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      drawing.begin();
      const ink = tool === "eraser" ? null : color.value;
      if (tool === "fill") drawing.fill(cursor.x, cursor.y, ink);
      else drawing.set(cursor.x, cursor.y, ink);
      if (drawing.commit()) changed();
      else render();
    }
  });
  root.addEventListener("keydown", (event) => {
    if (!drawing || event.target.closest(".document-dialog")) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === "s") {
      event.preventDefault();
      finishStroke();
      updateStudioDraft(drawing.snapshot());
      flushStudio();
      return;
    }
    if (event.target.closest("input,select,textarea")) return;
    if ((event.ctrlKey || event.metaKey) && ["z", "y"].includes(key)) {
      event.preventDefault();
      finishStroke();
      if (key === "y" || event.shiftKey) {
        if (drawing.redo()) changed();
      } else if (drawing.undo()) changed();
    } else if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      ["p", "b", "f"].includes(key)
    ) {
      event.preventDefault();
      finishStroke();
      chooseTool({ p: "pencil", b: "eraser", f: "fill" }[key]);
    }
  });
  name.oninput = () => {
    if (drawing) {
      drawing.project.name = name.value.slice(0, 80);
      updateStudioDraft(drawing.snapshot());
    }
  };
  color.oninput = () => {
    finishStroke();
    renderPalette();
  };
  zoom.onchange =
    grid.onchange =
    exportScale.onchange =
      () => {
        finishStroke();
        render();
      };
  const inputs = [...root.querySelectorAll("input,select")];
  for (const control of [...controls, ...inputs]) control.disabled = true;
  canvas.inert = true;
  const unsubscribe = subscribeStudio((text) => {
    if (!disposed) root.querySelector(".studio-save-state").textContent = text;
  });
  loadStudioDraft().then((project) => {
    if (disposed) return;
    drawing = new StudioDrawing(project);
    name.value = drawing.project.name;
    size.value = drawing.project.size;
    for (const control of [...controls, ...inputs]) control.disabled = false;
    canvas.inert = false;
    chooseTool("pencil");
    renderPalette();
    render();
    message(
      "Sua tela está pronta. Desenhe um pixel ou arraste para fazer um traço.",
    );
  });
  const beforeExit = (event) => {
    if (stroke) {
      finishStroke();
      event.preventDefault();
      event.returnValue = "";
    }
  };
  window.addEventListener("beforeunload", beforeExit);
  window.addEventListener("blur", finishStroke);
  root.dispose = () => {
    window.removeEventListener("beforeunload", beforeExit);
    window.removeEventListener("blur", finishStroke);
    finishStroke();
    disposed = true;
    unsubscribe();
    dialog.cancel();
    flushStudio();
  };
  return root;
}
