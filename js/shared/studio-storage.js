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
    if (mode === "readwrite" && project.projectId)
      store.put(project, `project:${project.projectId}`);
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
      if (draft && !draft.projectId) {
        draft = { ...draft, projectId: crypto.randomUUID() };
        return operation("readwrite", draft).then(() =>
          report("Desenho recuperado deste navegador."),
        );
      }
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
  draft = structuredClone({
    ...project,
    projectId: project.projectId || draft?.projectId || crypto.randomUUID(),
  });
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

export const hasUnsavedStudio = () => savedRevision < revision;
export async function listStudioProjects() {
  await flushStudio();
  const db = await openDatabase();
  const values = await new Promise((resolve, reject) => {
    const tx = db.transaction("projects", "readonly"),
      r = tx.objectStore("projects").getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(new Error("Não foi possível listar os projetos."));
  });
  const projects = new Map();
  for (const project of values)
    if (validStudioProject(project) && project.projectId)
      projects.set(project.projectId, project);
  return [...projects.values()];
}
export async function prepareStudioSwitch() {
  await flushStudio();
  if (hasUnsavedStudio())
    throw new Error(
      "Salve o desenho atual antes de trocar de projeto, ou baixe uma cópia PNG.",
    );
}
export async function selectStudioProject(id) {
  await prepareStudioSwitch();
  const project = (await listStudioProjects()).find(
    (project) => project.projectId === id,
  );
  if (!project) throw new Error("O projeto não está mais disponível.");
  updateStudioDraft(project);
  await flushStudio();
  return structuredClone(draft);
}
