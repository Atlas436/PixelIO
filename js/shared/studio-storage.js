import { validStudioProject } from "./studio-model.js";
let database,
  draft,
  loaded,
  timer,
  queue = Promise.resolve(),
  revision = 0,
  savedRevision = 0,
  queuedRevision = 0;
let status = "Abrindo desenho…";
const listeners = new Set();
function report(text) {
  status = text;
  for (const listener of listeners) listener(text);
}
function openDatabase() {
  return (database ||= new Promise((resolve, reject) => {
    const request = indexedDB.open("pixel-oi-studio", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("projects");
    request.onerror = () => reject(new Error("Armazenamento indisponível."));
    request.onblocked = () =>
      reject(
        new Error("Feche outras abas do Pixel.OI para liberar o desenho."),
      );
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        database = null;
      };
      resolve(db);
    };
  }).catch((error) => {
    database = null;
    throw error;
  }));
}
async function operation(mode, project) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("projects", mode),
      store = tx.objectStore("projects"),
      request =
        mode === "readonly"
          ? store.get("current")
          : store.put(project, "current");
    let result;
    request.onsuccess = () => {
      result = request.result;
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () =>
      reject(new Error("O navegador não conseguiu salvar o desenho."));
  });
}
export async function loadStudioDraft() {
  loaded ||= operation("readonly")
    .then((project) => {
      if (project && !validStudioProject(project)) {
        report(
          "Não foi possível recuperar o desenho salvo. Você pode começar outro desenho.",
        );
        return;
      }
      draft = project;
      report(
        project
          ? "Desenho recuperado deste navegador."
          : "Seu desenho será salvo automaticamente neste navegador.",
      );
    })
    .catch(() =>
      report(
        "Armazenamento indisponível. O desenho ficará na sessão; baixe um PNG para guardar.",
      ),
    );
  await loaded;
  return draft ? structuredClone(draft) : undefined;
}
export function subscribeStudio(listener) {
  listeners.add(listener);
  listener(status);
  return () => listeners.delete(listener);
}
export function updateStudioDraft(project) {
  draft = structuredClone(project);
  revision++;
  report("Salvando desenho…");
  clearTimeout(timer);
  timer = setTimeout(() => flushStudio(), 250);
}
export function flushStudio() {
  clearTimeout(timer);
  if (!draft || savedRevision === revision || queuedRevision === revision)
    return queue;
  const version = revision,
    project = structuredClone(draft);
  queuedRevision = version;
  queue = queue
    .then(() => operation("readwrite", project))
    .then(() => {
      savedRevision = version;
      if (version === revision) report("Desenho salvo neste navegador.");
    })
    .catch(() => {
      if (version === revision)
        report(
          "Não foi possível salvar. O desenho está na sessão; use Salvar agora ou baixe um PNG antes de sair.",
        );
    })
    .finally(() => {
      if (queuedRevision === version) queuedRevision = 0;
    });
  return queue;
}
window.addEventListener("beforeunload", (event) => {
  if (savedRevision < revision) {
    event.preventDefault();
    event.returnValue = "";
  }
});
