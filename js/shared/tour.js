import { iconButton } from "./assets.js";
const key = "pixel-oi:tour-seen";
let banner, active;
const steps = [
  [
    "Sua área de trabalho",
    "Um clique num ícone abre o app. Notas, Arquivos e Galeria guardam seus dados neste navegador.",
  ],
  [
    "Barra de tarefas",
    "O menu mostra todos os apps. Clique na tarefa para minimizar ou voltar. Em Configurações você pode ocultar a barra; Alt + T mostra seus controles.",
  ],
  [
    "Janelas do seu jeito",
    "Arraste o título para mover e as bordas para redimensionar. Alt + Shift + ← ou → encaixa a janela de um lado; ↑ maximiza e ↓ restaura.",
  ],
  [
    "Crie, jogue e explore",
    "Use o Studio para pixel art, Música para seus áudios e links, e Spider para jogar. O Guia responde dúvidas sobre a interface e o projeto.",
  ],
  [
    "Guarde o que você criou",
    "Em Configurações, confira o armazenamento e exporte backups. Arquivos e Galeria têm Lixeira. Limpar os dados do navegador pode apagar seus trabalhos; o backup permite recuperá-los.",
  ],
];
function remember() {
  try {
    localStorage.setItem(key, "true");
  } catch {}
}
export function closeTour() {
  banner?.remove();
  banner = null;
  active?.();
}
export function showTour() {
  closeTour();
  const system = document.querySelector("#system");
  if (!system || system.hidden) return;
  const previous = document.activeElement,
    states = [...system.children].map((child) => [child, child.inert]);
  for (const [child] of states) child.inert = true;
  const overlay = document.createElement("section");
  overlay.className = "tour-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "tour-title");
  overlay.innerHTML =
    '<div class="tour-card"><p class="tour-step" aria-live="polite"></p><h3 id="tour-title" tabindex="-1"></h3><p class="tour-description"></p><div class="tour-actions"></div></div>';
  const actions = overlay.querySelector(".tour-actions");
  let step = 0;
  function button(icon, label, callback) {
    const b = iconButton(icon, label, callback);
    b.append(document.createTextNode(label));
    actions.append(b);
    return b;
  }
  const back = button("seta", "Anterior", () => {
    step--;
    render();
  });
  const next = button("iniciar", "Próximo", () => {
    if (step === steps.length - 1) finish();
    else {
      step++;
      render();
    }
  });
  button("fechar", "Pular passeio", finish);
  function finish() {
    remember();
    closeTour();
  }
  function render() {
    overlay.querySelector(".tour-step").textContent =
      `Passo ${step + 1} de ${steps.length}`;
    overlay.querySelector("h3").textContent = steps[step][0];
    overlay.querySelector(".tour-description").textContent = steps[step][1];
    back.disabled = step === 0;
    next.lastChild.textContent =
      step === steps.length - 1 ? "Concluir" : "Próximo";
    next.setAttribute(
      "aria-label",
      step === steps.length - 1 ? "Concluir" : "Próximo",
    );
    overlay.querySelector("h3").focus();
  }
  overlay.onkeydown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      finish();
    }
    if (event.key === "Tab") {
      const buttons = [...actions.querySelectorAll("button:not(:disabled)")];
      const index = buttons.indexOf(document.activeElement);
      event.preventDefault();
      buttons[
        index < 0
          ? event.shiftKey
            ? buttons.length - 1
            : 0
          : (index + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length
      ].focus();
    }
  };
  active = () => {
    active = null;
    overlay.remove();
    for (const [child, inert] of states) child.inert = inert;
    if (previous?.isConnected) previous.focus();
  };
  system.append(overlay);
  render();
}
export function offerTour() {
  try {
    if (localStorage.getItem(key) === "true") return;
  } catch {}
  if (banner || active) return;
  banner = document.createElement("aside");
  banner.className = "tour-invitation";
  banner.setAttribute("aria-label", "Primeiro acesso");
  const text = document.createElement("p");
  text.textContent =
    "Primeira vez por aqui? Conheça o Pixel.OI em cinco passos.";
  banner.append(text);
  for (const [label, icon, action] of [
    ["Conhecer o Pixel.OI", "iniciar", showTour],
    [
      "Agora não",
      "fechar",
      () => {
        remember();
        closeTour();
      },
    ],
  ]) {
    const button = iconButton(icon, label, action);
    button.append(document.createTextNode(label));
    banner.append(button);
  }
  document.querySelector("#system").append(banner);
}

document.addEventListener(
  "click",
  (event) => {
    if (banner && event.target.closest("[data-app],#app-list button")) {
      banner.remove();
      banner = null;
    }
  },
  true,
);
