import { iconButton } from "./assets.js";
import {
  createBackup,
  parseBackup,
  backupSummary,
  restoreBackup,
} from "./backup.js";
import { downloadDocument } from "./documents-store.js";
export function setupBackupUI(content) {
  const section = document.createElement("section");
  section.className = "backup-settings";
  section.innerHTML =
    '<h4>Backup dos dados locais</h4><p>Exporte notas, arquivos, lixeira, projetos Studio, partida Spider e links salvos. Guarde o arquivo em um lugar seguro: ele contém seus documentos e imagens.</p><div class="backup-buttons"></div><input type="file" accept="application/json,.json" hidden><p class="backup-status" role="status"></p>';
  content.append(section);
  const input = section.querySelector("input"),
    status = section.querySelector(".backup-status");
  let disposed = false;
  function overlay(title) {
    const previous = document.activeElement,
      system = document.querySelector("#system"),
      host = document.createElement("section");
    host.className = "backup-overlay";
    host.setAttribute("role", "dialog");
    host.setAttribute("aria-label", title);
    const box = document.createElement("div"),
      heading = document.createElement("h3"),
      message = document.createElement("p"),
      close = document.createElement("button");
    heading.textContent = title;
    close.type = "button";
    close.textContent = "Voltar";
    const states = [...system.children].map((child) => [child, child.inert]);
    for (const [child] of states) child.inert = true;
    box.append(heading, message, close);
    host.append(box);
    system.append(host);
    close.onclick = () => {
      for (const [child, inert] of states) child.inert = inert;
      host.remove();
      if (previous?.isConnected) previous.focus();
    };
    close.focus();
    return { host, box, message, close };
  }
  const exportButton = iconButton("download", "Exportar backup", async () => {
    const ui = overlay("Exportar backup");
    ui.close.disabled = true;
    ui.message.textContent = "Reunindo os dados locais…";
    try {
      const blob = await createBackup();
      downloadDocument({
        name: `pixel-oi-backup-${new Date().toISOString().slice(0, 10)}.json`,
        blob,
      });
      ui.message.textContent =
        "Backup gerado. Guarde o arquivo baixado para restaurar depois, inclusive em outro navegador.";
    } catch (error) {
      ui.message.textContent = error.message;
    } finally {
      ui.close.disabled = false;
      ui.close.focus();
    }
  });
  exportButton.append(document.createTextNode("Exportar backup"));
  section.querySelector(".backup-buttons").append(exportButton);
  const importButton = iconButton("upload", "Restaurar backup", () =>
    input.click(),
  );
  importButton.append(document.createTextNode("Restaurar backup"));
  section.querySelector(".backup-buttons").append(importButton);
  input.onchange = async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    const ui = overlay("Restaurar backup");
    ui.close.disabled = true;
    ui.message.textContent = "Conferindo o arquivo antes de alterar os dados…";
    let backup;
    try {
      backup = await parseBackup(file);
    } catch (error) {
      ui.message.textContent = error.message;
      ui.close.disabled = false;
      return;
    }
    if (disposed) {
      ui.close.disabled = false;
      return;
    }
    ui.message.textContent =
      backupSummary(backup) +
      " As notas e os arquivos serão adicionados como cópias; arquivos ficam em uma pasta nova. Os apps serão fechados para finalizar o salvamento antes da importação.";
    const label = document.createElement("label"),
      replace = document.createElement("input");
    replace.type = "checkbox";
    replace.checked = true;
    label.append(
      replace,
      document.createTextNode(
        " Restaurar também a partida Spider e o desenho atual (substitui os atuais quando presentes no backup). Os projetos anteriores do Studio permanecem em Meus projetos.",
      ),
    );
    const apply = document.createElement("button");
    apply.type = "button";
    apply.textContent = "Confirmar restauração";
    ui.box.insertBefore(label, ui.close);
    ui.box.insertBefore(apply, ui.close);
    ui.close.disabled = false;
    apply.onclick = async () => {
      apply.disabled = true;
      replace.disabled = true;
      ui.close.disabled = true;
      ui.message.textContent =
        "Finalizando o salvamento dos apps e restaurando…";
      try {
        document
          .querySelector("#system")
          .dispatchEvent(new CustomEvent("pixel:prepare-data-import"));
        await restoreBackup(backup, { replaceCurrent: replace.checked });
        ui.message.textContent =
          "Backup restaurado. Recarregue para os aplicativos usarem os dados recuperados.";
        apply.remove();
        label.remove();
        ui.close.textContent = "Recarregar Pixel.OI";
        ui.close.onclick = () => location.reload();
      } catch (error) {
        ui.message.textContent = error.message;
        apply.remove();
        label.remove();
      } finally {
        ui.close.disabled = false;
        ui.close.focus();
      }
    };
  };
  return () => {
    disposed = true;
  };
}
