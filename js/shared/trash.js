import { iconButton } from "./assets.js";
import {
  listTrashedFiles,
  restoreFile,
  deleteFilePermanently,
  subscribeDocuments,
} from "./documents-store.js";
import { createDocumentDialog } from "./document-dialog.js";
export function createTrash(root, shell) {
  const panel = document.createElement("section");
  panel.className = "trash-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Lixeira");
  shell.querySelector(".document-toolbar").after(panel);
  const dialog = createDocumentDialog(root, shell);
  let disposed = false,
    revision = 0;
  const toggle = iconButton("excluir", "Abrir Lixeira", () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) render();
    toggle.setAttribute("aria-expanded", String(!panel.hidden));
  });
  toggle.append(document.createTextNode("Lixeira"));
  toggle.setAttribute("aria-expanded", "false");
  shell.querySelector(".document-toolbar").append(toggle);
  async function render() {
    const token = ++revision;
    try {
      const records = await listTrashedFiles();
      if (disposed || token !== revision) return;
      panel.replaceChildren();
      const heading = document.createElement("h4");
      heading.textContent = "Lixeira — " + records.length + " item(ns)";
      panel.append(heading);
      const help = document.createElement("p");
      help.textContent =
        "Restaurar devolve o item à pasta original, ou à raiz se ela não existir. Excluir definitivamente não pode ser desfeito.";
      panel.append(help);
      for (const record of records) {
        const row = document.createElement("div");
        row.className = "trash-row";
        const name = document.createElement("span");
        name.textContent = record.name;
        row.append(name);
        const restore = iconButton(
          "seta",
          "Restaurar " + record.name,
          async () => {
            restore.disabled = true;
            try {
              await restoreFile(record.id);
              await render();
            } catch (error) {
              help.textContent = error.message;
              restore.disabled = false;
            }
          },
        );
        restore.append(document.createTextNode("Restaurar"));
        const remove = iconButton(
          "excluir",
          "Excluir definitivamente " + record.name,
          async () => {
            if (
              !(await dialog.confirm(
                "Excluir definitivamente?",
                `Apagar “${record.name}” para sempre? Não será possível restaurar pela Lixeira.`,
                "Excluir definitivamente",
              )) ||
              disposed
            )
              return;
            try {
              await deleteFilePermanently(record.id);
              await render();
            } catch (error) {
              help.textContent = error.message;
            }
          },
        );
        remove.append(document.createTextNode("Excluir definitivamente"));
        row.append(restore, remove);
        panel.append(row);
      }
    } catch (error) {
      if (!disposed) panel.textContent = error.message;
    }
  }
  const unsubscribe = subscribeDocuments((change) => {
    if (change.store === "files" && !panel.hidden) render();
  });
  return {
    dispose() {
      disposed = true;
      revision++;
      unsubscribe();
      dialog.cancel();
    },
  };
}
