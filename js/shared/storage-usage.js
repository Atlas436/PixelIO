import { iconButton } from "./assets.js";
export function storageSummary(estimate) {
  const usage = Number(estimate?.usage),
    quota = Number(estimate?.quota);
  if (
    !Number.isFinite(usage) ||
    usage < 0 ||
    !Number.isFinite(quota) ||
    quota <= 0
  )
    return null;
  return {
    usage,
    quota,
    ratio: Math.min(1, usage / quota),
    nearLimit: usage / quota >= 0.8,
  };
}
const bytes = (value) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(
    value / 1024 / 1024,
  ) + " MB";
export function setupStorageUsage(content) {
  const section = document.createElement("section");
  section.className = "storage-settings";
  section.innerHTML = `<h4>Armazenamento neste navegador</h4><p class="storage-description" role="status"></p><progress max="1" value="0" aria-label="Espaço ocupado" hidden></progress><p>Estimativa do navegador para este site, incluindo dados locais e possíveis caches. O limite pode mudar; não é o espaço livre total do computador. Itens na Lixeira ainda ocupam espaço. Exporte um backup antes de limpar dados.</p>`;
  const refresh = iconButton("atualizar", "Atualizar armazenamento", update);
  refresh.append(document.createTextNode("Atualizar"));
  section.append(refresh);
  content.append(section);
  let disposed = false;
  async function update() {
    refresh.disabled = true;
    const status = section.querySelector(".storage-description"),
      progress = section.querySelector("progress");
    try {
      const summary = storageSummary(await navigator.storage?.estimate?.());
      if (disposed) return;
      progress.hidden = !summary;
      section.classList.toggle("storage-warning", !!summary?.nearLimit);
      if (!summary)
        status.textContent =
          "Este navegador não informa o espaço disponível. Seus arquivos continuam acessíveis pelos apps.";
      else {
        progress.value = summary.ratio;
        status.textContent =
          `${bytes(summary.usage)} usados de aproximadamente ${bytes(summary.quota)} (${Math.round(summary.ratio * 100)}%).` +
          (summary.nearLimit
            ? " Espaço perto do limite. Faça um backup e revise a Lixeira para liberar espaço."
            : "");
      }
    } catch {
      if (!disposed)
        status.textContent =
          "Não foi possível consultar o espaço agora. Tente atualizar.";
    } finally {
      if (!disposed) refresh.disabled = false;
    }
  }
  update();
  const timer = setInterval(update, 15000);
  return () => {
    disposed = true;
    clearInterval(timer);
  };
}

export function monitorStorage(onWarning) {
  let stopped = false,
    warned = false,
    checking = false;
  async function check() {
    if (stopped || checking || warned) return;
    checking = true;
    try {
      const summary = storageSummary(await navigator.storage?.estimate?.());
      if (!stopped && summary?.nearLimit) {
        warned = true;
        onWarning(
          "O armazenamento do Pixel.OI está perto do limite. Abra Configurações para conferir o espaço e exportar um backup.",
        );
      }
    } catch {
    } finally {
      checking = false;
    }
  }
  check();
  const timer = setInterval(check, 60000);
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
