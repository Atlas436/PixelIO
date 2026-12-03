export const accessibilityKey = "pixel-oi:accessibility";
export function validAccessibility(value) {
  return (
    value &&
    [14, 16, 18].includes(value.textSize) &&
    typeof value.highContrast === "boolean" &&
    typeof value.reduceMotion === "boolean"
  );
}
const defaults = { textSize: 14, highContrast: false, reduceMotion: false };
export function getAccessibility() {
  try {
    const value = JSON.parse(localStorage.getItem(accessibilityKey));
    return validAccessibility(value) ? value : { ...defaults };
  } catch {
    return { ...defaults };
  }
}
export function applyAccessibility(value) {
  const root = document.documentElement;
  root.style.fontSize = `${value.textSize}px`;
  root.dataset.textSize = String(value.textSize);
  root.dataset.highContrast = String(value.highContrast);
  root.dataset.reduceMotion = String(value.reduceMotion);
  window.dispatchEvent(new Event("pixel:accessibility"));
}
export function setAccessibility(value) {
  if (!validAccessibility(value))
    throw new Error("Preferências de acessibilidade inválidas.");
  applyAccessibility(value);
  try {
    localStorage.setItem(accessibilityKey, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function setupAccessibility() {
  applyAccessibility(getAccessibility());
  window.addEventListener("storage", (event) => {
    if (event.key === accessibilityKey || event.key === null)
      applyAccessibility(getAccessibility());
  });
}
export function setupAccessibilityUI(content) {
  const section = document.createElement("section");
  section.className = "accessibility-settings";
  section.innerHTML = `<h4>Acessibilidade</h4><label>Tamanho dos textos <select aria-label="Tamanho dos textos"><option value="14">Padrão</option><option value="16">Maior</option><option value="18">Muito maior</option></select></label><label class="settings-option"><span>Alto contraste</span><input type="checkbox" aria-label="Alto contraste"></label><label class="settings-option"><span>Reduzir animações</span><input type="checkbox" aria-label="Reduzir animações"></label><p>Reduzir animações também respeita a preferência do sistema. Estas opções não alteram os pixels das suas artes.</p><p role="status"></p>`;
  content.append(section);
  const size = section.querySelector("select"),
    [contrast, motion] = section.querySelectorAll("input"),
    status = section.querySelector('[role="status"]');
  function sync() {
    const root = document.documentElement;
    size.value = parseInt(root.style.fontSize) || 14;
    contrast.checked = root.dataset.highContrast === "true";
    motion.checked = root.dataset.reduceMotion === "true";
  }
  sync();
  section.onchange = () => {
    const saved = setAccessibility({
      textSize: Number(size.value),
      highContrast: contrast.checked,
      reduceMotion: motion.checked,
    });
    status.textContent = saved
      ? "Preferências salvas neste navegador."
      : "Aplicado nesta sessão; o navegador não permitiu salvar.";
  };
  window.addEventListener("pixel:accessibility", sync);
  return () => window.removeEventListener("pixel:accessibility", sync);
}
