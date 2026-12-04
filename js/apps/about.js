import { articlePdf, articleSections } from "../shared/project-article.js";
import { commands, members, projectVersion } from "../shared/project-info.js";
export function createAbout() {
  const root = document.createElement("article");
  root.className = "about-app";
  root.innerHTML = `<header class="about-heading"><p class="eyebrow">PIXEL.OI / SOBRE</p><h3>Um pequeno universo, pixel por pixel.</h3><p class="about-version"></p></header><section><h4>A ideia</h4><p>O Pixel.OI nasceu da vontade de transformar uma página da web em um lugar para explorar. Em vez de apenas navegar por telas, a proposta é abrir janelas, descobrir aplicativos e criar pequenas coisas em uma interface com personalidade própria.</p><p>Com arte em pixels, cores acolhedoras e ferramentas para escrever, ouvir música, organizar imagens e jogar, o projeto reúne criatividade e tecnologia em uma experiência que lembra um computador dentro do navegador.</p></section><section><h4>De onde veio a inspiração</h4><p>A inspiração vem de sites que recriam interfaces de computadores antigos, como o Windows96, e da estética dos desktops clássicos: janelas, ícones, barra de tarefas e a curiosidade de descobrir o que cada botão faz. O Pixel.OI traz esse espírito para um espaço com identidade visual e ideias próprias.</p></section><section><h4>Quem faz o projeto</h4><ul class="about-members"></ul></section><section><h4>Códigos e comandos</h4><p>No Terminal, os comandos começam com <code>pixel</code>. Os nomes dos apps também funcionam sem acentos.</p><div class="about-command-table"><table><caption>Comandos da linguagem Pixel</caption><thead><tr><th scope="col">Código</th><th scope="col">O que faz</th></tr></thead><tbody></tbody></table></div><p>Exemplos: <code>pixel abrir musica</code>, <code>pixel abrir galeria</code> e <code>pixel abrir sobre</code>.</p><a href="https://github.com/Atlas436/PixelIO" target="_blank" rel="noopener noreferrer">Ver o código-fonte do projeto no GitHub ↗</a></section><section class="about-shortcuts"><h4>Atalhos de teclado e janelas</h4><p>Use os atalhos na janela ativa:</p><ul><li><kbd>Alt + Shift + ←</kbd> — encaixar à esquerda.</li><li><kbd>Alt + Shift + →</kbd> — encaixar à direita.</li><li><kbd>Alt + Shift + ↑</kbd> — maximizar.</li><li><kbd>Alt + Shift + ↓</kbd> — voltar ao tamanho livre anterior.</li></ul><p>Para deixar dois apps lado a lado, abra cada um e encaixe um à esquerda e o outro à direita. O encaixe requer uma área de pelo menos 640 px; ao reduzir a tela, uma janela já encaixada ocupa a área inteira.</p><p>Arraste as bordas ou os cantos para ajustar o tamanho, e o título para mover a janela. O menu <strong>Organizar</strong>, no topo de cada janela, oferece as mesmas opções de encaixe, maximizar e restaurar o tamanho.</p><p>Os atalhos <kbd>Win + setas</kbd> também funcionam quando o sistema os repassa ao navegador. Se o Windows reservar essas teclas, use <kbd>Alt + Shift + setas</kbd> ou o menu Organizar.</p></section><section class="about-article"><h4>Artigo do projeto</h4><p>Leia o texto completo abaixo ou consulte o documento original.</p><p class="about-article-links"><a data-article-open target="_blank" rel="noopener noreferrer">Abrir PDF ↗</a> · <a data-article-download download="RESUMO.pdf">Baixar PDF</a></p><div class="about-article-text"></div></section>`;
  root.querySelector(".about-version").textContent =
    `Pixel.OI · versão ${projectVersion}`;
  for (const name of members) {
    const li = document.createElement("li");
    li.textContent = name;
    root.querySelector(".about-members").append(li);
  }
  for (const command of commands) {
    const tr = document.createElement("tr"),
      td = document.createElement("td"),
      description = document.createElement("td"),
      code = document.createElement("code");
    code.textContent = command.syntax;
    td.append(code);
    description.textContent = command.description;
    tr.append(td, description);
    root.querySelector("tbody").append(tr);
  }
  root.querySelector("[data-article-open]").href = articlePdf;
  root.querySelector("[data-article-download]").href = articlePdf;
  const article = root.querySelector(".about-article-text");
  for (const section of articleSections) {
    const heading = document.createElement("h5");
    heading.textContent = section.title;
    article.append(heading);
    for (const paragraph of section.paragraphs) {
      const text = document.createElement("p");
      text.textContent = paragraph;
      article.append(text);
    }
  }
  const tabs = document.createElement("div");
  tabs.className = "about-tabs";
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Seções do Sobre");
  const infoPanel = document.createElement("div"),
    articlePanel = document.createElement("div");
  for (const section of [...root.querySelectorAll(":scope > section")])
    (section.classList.contains("about-article")
      ? articlePanel
      : infoPanel
    ).append(section);
  const panels = [infoPanel, articlePanel];
  const buttons = ["Sobre o projeto", "Artigo"].map((label, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.id = `about-tab-${index}`;
    button.textContent = label;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", `about-panel-${index}`);
    const panel = panels[index];
    panel.id = `about-panel-${index}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", button.id);
    panel.tabIndex = 0;
    button.onclick = () => select(index);
    button.onkeydown = (event) => {
      const target = {
        ArrowRight: (index + 1) % 2,
        ArrowLeft: (index + 1) % 2,
        Home: 0,
        End: 1,
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(target);
      buttons[target].focus();
    };
    tabs.append(button);
    return button;
  });
  function select(index) {
    buttons.forEach((button, i) => {
      button.setAttribute("aria-selected", String(i === index));
      button.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    root.scrollTop = 0;
  }
  root.querySelector(".about-heading").after(tabs);
  root.append(infoPanel, articlePanel);
  select(0);
  return root;
}
