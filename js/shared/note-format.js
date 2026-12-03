export const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const inline = (text) =>
  escapeHtml(text).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
export function formatNoteHtml(text) {
  let html = "",
    list = false,
    paragraph = [];
  function flush() {
    if (paragraph.length) {
      html += `<p>${paragraph.map(inline).join("<br>")}</p>`;
      paragraph = [];
    }
  }
  function closeList() {
    if (list) {
      html += "</ul>";
      list = false;
    }
  }
  for (const line of String(text).split("\n")) {
    const heading = /^(#{1,3})\s+(.+)$/.exec(line),
      item = /^[-*]\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      closeList();
      const level = heading[1].length + 1;
      html += `<h${level}>${inline(heading[2])}</h${level}>`;
    } else if (item) {
      flush();
      if (!list) {
        html += "<ul>";
        list = true;
      }
      html += `<li>${inline(item[1])}</li>`;
    } else if (!line.trim()) {
      flush();
      closeList();
    } else {
      closeList();
      paragraph.push(line);
    }
  }
  flush();
  closeList();
  return html;
}
