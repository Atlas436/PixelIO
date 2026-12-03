import { parseMusicLink } from "./music-links.js";
export const musicLibraryKey = "pixel-oi:music-links";
let memory;
export function validateMusicItems(items) {
  if (!Array.isArray(items) || items.length > 500)
    throw new Error("Lista de músicas inválida (máximo de 500 links).");
  return items.map((item) => {
    if (
      !item ||
      !["youtube", "spotify"].includes(item.provider) ||
      typeof item.url !== "string" ||
      typeof item.title !== "string" ||
      item.title.length > 100
    )
      throw new Error("Link salvo inválido.");
    const parsed = parseMusicLink(item.url, item.provider);
    return {
      id: typeof item.id === "string" ? item.id : crypto.randomUUID(),
      provider: item.provider,
      url: parsed.href,
      title: item.title || parsed.title,
    };
  });
}
export function getMusicLibrary() {
  if (!memory) {
    try {
      memory = validateMusicItems(
        JSON.parse(localStorage.getItem(musicLibraryKey) || "[]"),
      );
    } catch {
      memory = [];
    }
  }
  return structuredClone(memory);
}
export function saveMusicLink(provider, url, title = "") {
  const parsed = parseMusicLink(url, provider),
    items = getMusicLibrary(),
    existing = items.find(
      (item) => item.provider === provider && item.url === parsed.href,
    );
  const item = {
    id: existing?.id || crypto.randomUUID(),
    provider,
    url: parsed.href,
    title: title.trim().slice(0, 100) || existing?.title || parsed.title,
  };
  const result = validateMusicItems([
    item,
    ...items.filter((entry) => entry.id !== item.id),
  ]);
  localStorage.setItem(musicLibraryKey, JSON.stringify(result));
  memory = result;
  return item;
}
export function removeMusicLink(id) {
  const result = getMusicLibrary().filter((item) => item.id !== id);
  localStorage.setItem(musicLibraryKey, JSON.stringify(result));
  memory = result;
}
