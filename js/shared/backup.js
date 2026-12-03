import {
  accessibilityKey,
  getAccessibility,
  validAccessibility,
} from "./accessibility.js";
import { flushNotesForBackup } from "../apps/notes.js";
import { flushSpiderForBackup } from "../apps/spider.js";
import { flushStudio, hasUnsavedStudio } from "./studio-storage.js";
import { validStudioProject } from "./studio-model.js";
import { restoreSpiderRecord, spiderRecord } from "./spider-storage.js";
import {
  validateMusicItems,
  getMusicLibrary,
  musicLibraryKey,
} from "./music-library.js";
import { validateFilename, foldText } from "./documents-store.js";
import { folderTrail, isFolder, parentOf } from "./file-tree.js";
import { imageTypes, validateImage } from "./images.js";
const maxBytes = 100 * 1024 * 1024;
const digest = async (text) =>
  [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
    ),
  ]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
const schemas = {
  documents: {
    name: "pixel-oi-documents",
    stores: { notes: "id", files: "id" },
  },
  studio: { name: "pixel-oi-studio", stores: { projects: null } },
  spider: { name: "pixel-oi-spider", stores: { games: "id" } },
};
const fail = (message) => {
  throw new Error(message || "O arquivo de backup é inválido ou incompatível.");
};
const id = (value) =>
  typeof value === "string" &&
  value.length > 0 &&
  value.length <= 200 &&
  !/[\u0000-\u001f]/.test(value);
function open(spec) {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(spec.name, 1);
    r.onupgradeneeded = () => {
      for (const [name, keyPath] of Object.entries(spec.stores))
        if (!r.result.objectStoreNames.contains(name))
          r.result.createObjectStore(name, keyPath ? { keyPath } : undefined);
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () =>
      reject(new Error("Não foi possível abrir os dados locais."));
    r.onblocked = () =>
      reject(
        new Error("Feche outras abas do Pixel.OI para restaurar o backup."),
      );
  });
}
async function readDatabase(spec) {
  const db = await open(spec);
  try {
    return await new Promise((resolve, reject) => {
      const result = {},
        names = Object.keys(spec.stores),
        tx = db.transaction(names, "readonly");
      for (const name of names) {
        const store = tx.objectStore(name),
          keys = store.getAllKeys(),
          values = store.getAll();
        values.onsuccess = () => {
          result[name] = values.result.map((value, i) => ({
            key: keys.result[i],
            value,
          }));
        };
      }
      tx.oncomplete = () => resolve(result);
      tx.onabort = () =>
        reject(new Error("Não foi possível ler os dados locais."));
    });
  } finally {
    db.close();
  }
}
async function writeChanges(spec, changes) {
  const db = await open(spec);
  try {
    await new Promise((resolve, reject) => {
      const names = [...new Set(changes.map((c) => c.store))],
        tx = db.transaction(names, "readwrite");
      try {
        for (const change of changes) {
          const store = tx.objectStore(change.store);
          if (change.value === undefined) store.delete(change.key);
          else if (spec.stores[change.store]) store.put(change.value);
          else store.put(change.value, change.key);
        }
      } catch (error) {
        tx.abort();
      }
      tx.oncomplete = resolve;
      tx.onabort = () =>
        reject(new Error("O navegador não conseguiu concluir a restauração."));
    });
  } finally {
    db.close();
  }
}
export async function flushLocalData() {
  await Promise.all([
    flushNotesForBackup(),
    flushSpiderForBackup(),
    flushStudio(),
  ]);
  if (hasUnsavedStudio())
    throw new Error("Salve o desenho pendente antes de continuar.");
}
async function pack(value, budget) {
  if (value instanceof Blob) {
    budget.bytes += value.size;
    if (budget.bytes > maxBytes)
      fail("O backup suporta até 100 MB de arquivos e imagens.");
    const bytes = new Uint8Array(await value.arrayBuffer()),
      parts = [];
    for (let i = 0; i < bytes.length; i += 8192)
      parts.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
    return { $pixelBlob: 1, mime: value.type, data: btoa(parts.join("")) };
  }
  if (Array.isArray(value))
    return Promise.all(value.map((item) => pack(item, budget)));
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value))
      out[key] = await pack(item, budget);
    return out;
  }
  return value;
}
function unpack(value, budget, depth = 0) {
  if (depth > 20) fail();
  if (!value || typeof value !== "object") return value;
  if (value.$pixelBlob === 1) {
    if (
      typeof value.data !== "string" ||
      typeof value.mime !== "string" ||
      value.mime.length > 200 ||
      value.data.length > maxBytes * 1.4 ||
      value.data.length % 4 ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(value.data)
    )
      fail("Imagem ou arquivo inválido no backup.");
    let raw;
    try {
      raw = atob(value.data);
    } catch {
      fail();
    }
    budget.bytes += raw.length;
    if (budget.bytes > maxBytes)
      fail("O backup excede 100 MB de arquivos e imagens.");
    return new Blob([Uint8Array.from(raw, (c) => c.charCodeAt(0))], {
      type: value.mime,
    });
  }
  if (Array.isArray(value)) {
    if (value.length > 100000) fail();
    return value.map((item) => unpack(item, budget, depth + 1));
  }
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (["__proto__", "prototype", "constructor"].includes(key)) fail();
    out[key] = unpack(item, budget, depth + 1);
  }
  return out;
}
export async function createBackup() {
  await flushLocalData();
  const [documents, studio, spider] = await Promise.all([
    readDatabase(schemas.documents),
    readDatabase(schemas.studio),
    readDatabase(schemas.spider),
  ]);
  let autoHide = false;
  try {
    autoHide = localStorage.getItem("pixel-oi:taskbar-autohide") === "true";
  } catch {}
  const backup = {
    format: "pixel-oi-backup",
    version: 1,
    createdAt: new Date().toISOString(),
    data: {
      notes: documents.notes.map((r) => r.value),
      files: documents.files.map((r) => r.value),
      studio: studio.projects,
      spider: spider.games.find((r) => r.key === "current")?.value || null,
      music: getMusicLibrary(),
      preferences: { autoHide, accessibility: getAccessibility() },
    },
  };
  const encoded = await pack(backup, { bytes: 0 });
  encoded.checksum = await digest(JSON.stringify(encoded.data));
  const text = JSON.stringify(encoded);
  const blob = new Blob([text], { type: "application/json" });
  if (blob.size > 150 * 1024 * 1024)
    fail("O backup é grande demais para este formato (150 MB).");
  return blob;
}
export async function parseBackup(file) {
  if (file.size > 150 * 1024 * 1024) fail("Escolha um backup de até 150 MB.");
  let raw;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    fail("Não foi possível ler o JSON do backup.");
  }
  if (
    raw?.format !== "pixel-oi-backup" ||
    raw.version !== 1 ||
    !raw.data ||
    typeof raw.createdAt !== "string"
  )
    fail();
  const data = unpack(raw.data, { bytes: 0 });
  if (
    typeof raw.checksum !== "string" ||
    raw.checksum !== (await digest(JSON.stringify(raw.data)))
  )
    fail("Backup inválido: os dados foram alterados ou estão incompletos.");
  for (const key of ["notes", "files", "studio", "music"])
    if (!Array.isArray(data[key]) || data[key].length > 10000) fail();
  const unique = new Set();
  for (const note of data.notes) {
    if (
      !id(note.id) ||
      unique.has(note.id) ||
      typeof note.title !== "string" ||
      note.title.length > 1000 ||
      typeof note.body !== "string" ||
      note.body.length > 20 * 1024 * 1024 ||
      !Number.isFinite(note.createdAt) ||
      !Number.isFinite(note.updatedAt)
    )
      fail("Nota inválida no backup.");
    unique.add(note.id);
    if (note.images !== undefined && !Array.isArray(note.images)) fail();
    if ((note.images || []).length > 256) fail();
    for (const image of note.images || []) {
      if (
        !id(image.id) ||
        typeof image.name !== "string" ||
        typeof (image.caption || "") !== "string" ||
        !(image.blob instanceof Blob) ||
        !imageTypes.includes(image.blob.type)
      )
        fail("Anexo inválido.");
      await validateImage(image.blob);
    }
  }
  unique.clear();
  for (const file of data.files) {
    if (
      !id(file.id) ||
      unique.has(file.id) ||
      typeof file.name !== "string" ||
      !Number.isFinite(file.createdAt) ||
      !Number.isFinite(file.updatedAt)
    )
      fail("Arquivo inválido.");
    validateFilename(file.name);
    unique.add(file.id);
    if (
      file.parentId !== null &&
      file.parentId !== undefined &&
      !id(file.parentId)
    )
      fail();
    if (
      file.deletedAt !== undefined &&
      (!Number.isFinite(file.deletedAt) || file.deletedAt <= 0)
    )
      fail();
    if (
      !isFolder(file) &&
      (!(file.blob instanceof Blob) ||
        file.size !== file.blob.size ||
        typeof file.type !== "string" ||
        file.type !== (file.blob.type || "application/octet-stream"))
    )
      fail("Conteúdo de arquivo inválido.");
  }
  const active = data.files.filter((file) => !file.deletedAt);
  for (const file of active) {
    const trail = folderTrail(active, parentOf(file));
    if (!trail) fail("Estrutura de pastas inválida.");
    if (isFolder(file) && trail.some((folder) => folder.id === file.id)) fail();
  }
  const names = new Set();
  for (const file of active.filter(isFolder)) {
    const key = JSON.stringify([parentOf(file), foldText(file.name)]);
    if (names.has(key)) fail("Pastas duplicadas no mesmo local.");
    names.add(key);
  }
  const keys = new Set();
  for (const entry of data.studio) {
    if (
      !id(entry.key) ||
      (!entry.key.startsWith("project:") && entry.key !== "current") ||
      keys.has(entry.key) ||
      !validStudioProject(entry.value) ||
      (entry.value.projectId !== undefined && !id(entry.value.projectId))
    )
      fail("Projeto Studio inválido.");
    keys.add(entry.key);
  }
  if (data.spider && !restoreSpiderRecord(data.spider))
    fail("Partida Spider inválida.");
  data.music = validateMusicItems(data.music);
  if (typeof data.preferences?.autoHide !== "boolean")
    fail("Preferências inválidas.");
  if (
    data.preferences.accessibility !== undefined &&
    !validAccessibility(data.preferences.accessibility)
  )
    fail("Preferências de acessibilidade inválidas.");
  return { format: raw.format, version: 1, createdAt: raw.createdAt, data };
}
export function backupSummary(backup) {
  const d = backup.data;
  return `${d.notes.length} nota(s), ${d.files.filter((f) => !f.deletedAt).length} arquivo(s)/pasta(s), ${d.files.filter((f) => f.deletedAt).length} item(ns) na lixeira, ${new Set(d.studio.map((r) => r.value.projectId || r.key)).size} projeto(s), ${d.music.length} link(s) e ${d.spider ? "uma partida Spider" : "nenhuma partida Spider"}.`;
}
export async function restoreBackup(backup, { replaceCurrent = true } = {}) {
  const d = backup.data;
  await flushLocalData();
  const [documents, studio, spider] = await Promise.all([
    readDatabase(schemas.documents),
    readDatabase(schemas.studio),
    readDatabase(schemas.spider),
  ]);
  const notes = new Map(d.notes.map((note) => [note.id, crypto.randomUUID()])),
    files = new Map(d.files.map((file) => [file.id, crypto.randomUUID()]));
  const folderId = crypto.randomUUID(),
    now = Date.now(),
    documentChanges = [];
  if (d.files.length)
    documentChanges.push({
      store: "files",
      key: folderId,
      value: {
        id: folderId,
        kind: "folder",
        parentId: null,
        name: `Backup restaurado ${new Date().toISOString().slice(0, 10)} ${folderId.slice(0, 6)}`,
        createdAt: now,
        updatedAt: now,
      },
    });
  for (const note of d.notes) {
    const value = {
      id: notes.get(note.id),
      title: note.title,
      body: note.body,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
    };
    if (note.images)
      value.images = note.images.map((image) => ({
        id: crypto.randomUUID(),
        name: image.name,
        caption: image.caption || "",
        blob: image.blob,
      }));
    documentChanges.push({ store: "notes", key: value.id, value });
  }
  for (const file of d.files) {
    const value = {
      id: files.get(file.id),
      name: file.name,
      kind: isFolder(file) ? "folder" : "file",
      parentId: files.get(parentOf(file)) || folderId,
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
    };
    if (!isFolder(file))
      Object.assign(value, {
        blob: file.blob,
        size: file.blob.size,
        type: file.blob.type || "application/octet-stream",
        sourceNoteId: notes.get(file.sourceNoteId) || null,
      });
    if (file.deletedAt) value.deletedAt = file.deletedAt;
    documentChanges.push({ store: "files", key: value.id, value });
  }
  const projects = new Map(),
    studioChanges = [],
    canonical = new Map();
  for (const row of d.studio) {
    const old = row.value.projectId || row.key;
    if (!projects.has(old)) projects.set(old, crypto.randomUUID());
    const value = {
      version: 1,
      projectId: projects.get(old),
      name: row.value.name,
      size: row.value.size,
      pixels: [...row.value.pixels],
    };
    canonical.set(value.projectId, value);
  }
  const current = d.studio.find((row) => row.key === "current");
  if (current) {
    const value = current.value,
      projectId = projects.get(value.projectId || "current");
    canonical.set(projectId, {
      version: 1,
      projectId,
      name: value.name,
      size: value.size,
      pixels: [...value.pixels],
    });
  }
  for (const [projectId, value] of canonical)
    studioChanges.push({
      store: "projects",
      key: `project:${projectId}`,
      value,
    });
  if (replaceCurrent && current)
    studioChanges.push({
      store: "projects",
      key: "current",
      value: canonical.get(projects.get(current.value.projectId || "current")),
    });
  const previousCurrent = studio.projects.find(
    (row) => row.key === "current",
  )?.value;
  if (replaceCurrent && current && validStudioProject(previousCurrent)) {
    const projectId = previousCurrent.projectId || crypto.randomUUID();
    if (!studio.projects.some((row) => row.key === `project:${projectId}`))
      studioChanges.unshift({
        store: "projects",
        key: `project:${projectId}`,
        value: { ...previousCurrent, projectId },
      });
  }
  const gameChanges =
    replaceCurrent && d.spider
      ? [
          {
            store: "games",
            key: "current",
            value: spiderRecord(restoreSpiderRecord(d.spider)),
          },
        ]
      : [];
  const before = { documents, studio, spider },
    changes = {
      documents: documentChanges,
      studio: studioChanges,
      spider: gameChanges,
    },
    done = [];
  const oldMusic = localStorage.getItem(musicLibraryKey),
    oldPref = localStorage.getItem("pixel-oi:taskbar-autohide"),
    oldAccessibility = localStorage.getItem(accessibilityKey);
  const music = validateMusicItems(JSON.parse(oldMusic || "[]")),
    merged = [...music];
  for (const item of d.music)
    if (
      !merged.some(
        (existing) =>
          existing.provider === item.provider && existing.url === item.url,
      )
    )
      merged.push({ ...item, id: crypto.randomUUID() });
  validateMusicItems(merged);
  try {
    for (const key of ["documents", "studio", "spider"])
      if (changes[key].length) {
        await writeChanges(schemas[key], changes[key]);
        done.push(key);
      }
    if (d.preferences.accessibility)
      localStorage.setItem(
        accessibilityKey,
        JSON.stringify(d.preferences.accessibility),
      );
    localStorage.setItem(musicLibraryKey, JSON.stringify(merged));
    localStorage.setItem(
      "pixel-oi:taskbar-autohide",
      String(d.preferences.autoHide),
    );
  } catch (error) {
    let rollbackFailed = false;
    for (const key of done.reverse()) {
      const rollback = changes[key].map((change) => ({
        ...change,
        value: before[key][change.store].find((row) => row.key === change.key)
          ?.value,
      }));
      try {
        await writeChanges(schemas[key], rollback);
      } catch {
        rollbackFailed = true;
      }
    }
    try {
      if (oldAccessibility === null) localStorage.removeItem(accessibilityKey);
      else localStorage.setItem(accessibilityKey, oldAccessibility);
      if (oldMusic === null) localStorage.removeItem(musicLibraryKey);
      else localStorage.setItem(musicLibraryKey, oldMusic);
      if (oldPref === null)
        localStorage.removeItem("pixel-oi:taskbar-autohide");
      else localStorage.setItem("pixel-oi:taskbar-autohide", oldPref);
    } catch {
      rollbackFailed = true;
    }
    throw new Error(
      rollbackFailed
        ? "A restauração não terminou e não foi possível desfazer todas as etapas. Preserve o arquivo de backup e confira os dados antes de continuar."
        : "A restauração falhou e as alterações foram desfeitas. Seus dados anteriores foram preservados.",
    );
  }
  return backupSummary(backup);
}
