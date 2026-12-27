const trigger = document.getElementById("musingsOpen");
const dialog = document.getElementById("musingsDialog");
const closeButton = document.getElementById("musingsClose");
const title = document.getElementById("musingsDialogTitle");
const indexTitle = title.textContent;
const index = document.getElementById("musingsIndex");
const list = document.getElementById("musingsList");
const status = document.getElementById("musingsStatus");
const article = document.getElementById("musingsArticle");
const directory = new URL("./data/musings/", import.meta.url);

let request;
let lastLink;
let markdown;

function startRequest() {
  request?.abort();
  request = new AbortController();
  return request.signal;
}

async function fetchLocal(url, signal) {
  const response = await fetch(url, { signal, cache: "no-cache" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

function showIndex() {
  request?.abort();
  title.textContent = indexTitle;
  article.replaceChildren();
  article.hidden = true;
  closeButton.setAttribute("aria-label", "Close musings");
  index.hidden = false;
  dialog.scrollTop = 0;
  (lastLink ?? title).focus({ preventScroll: true });
}

function postUrl(file) {
  if (typeof file !== "string") return null;

  try {
    const url = new URL(file, directory);
    if (
      url.origin === directory.origin &&
      url.pathname.startsWith(directory.pathname) &&
      url.pathname.toLowerCase().endsWith(".md") &&
      !/%(?:2f|5c)/i.test(url.pathname) &&
      !url.search &&
      !url.hash
    ) {
      return url;
    }
  } catch {
    return null;
  }
  return null;
}

function renderPost(source, url, heading) {
  const template = document.createElement("template");
  template.innerHTML = markdown.render(source);

  const first = template.content.firstElementChild;
  if (first?.matches("h1") && first.textContent.trim() === heading) first.remove();

  // Relative images and links belong to the Markdown file, not the homepage.
  for (const element of template.content.querySelectorAll("[href], [src]")) {
    const attribute = element.hasAttribute("href") ? "href" : "src";
    const value = element.getAttribute(attribute);
    if (value.startsWith("#")) continue;
    try {
      element.setAttribute(attribute, new URL(value, url).href);
    } catch {
      element.removeAttribute(attribute);
    }
  }
  article.replaceChildren(template.content);
}

async function showPost(link) {
  const signal = startRequest();
  lastLink = link;
  const heading = link.textContent;
  title.textContent = heading;
  index.hidden = true;
  closeButton.setAttribute("aria-label", "Back to musings");
  article.hidden = false;
  article.textContent = "Loading...";
  dialog.scrollTop = 0;
  title.focus({ preventScroll: true });

  try {
    const [source, renderer] = await Promise.all([
      fetchLocal(link.href, signal).then(response => response.text()),
      markdown ? null : import("./vendor/markdown-it.esm.min.mjs"),
    ]);
    if (signal.aborted || !dialog.open) return;
    if (renderer) markdown = renderer.default({ html: false });
    renderPost(source, link.href, heading);
  } catch {
    if (!signal.aborted && dialog.open) article.textContent = "Couldn't load this musing.";
  }
}

async function openMusings() {
  lastLink = null;
  list.replaceChildren();
  status.textContent = "Loading...";
  dialog.showModal();
  showIndex();
  const signal = startRequest();

  try {
    const response = await fetchLocal(new URL("index.json", directory), signal);
    const entries = await response.json();
    if (signal.aborted || !dialog.open) return;

    for (const entry of entries) {
      const url = postUrl(entry?.file);
      if (!url || typeof entry.title !== "string" || !entry.title.trim()) continue;
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = url.href;
      link.textContent = entry.title.trim();
      item.append(link);
      list.append(item);
    }
    status.textContent = list.children.length ? "" : "No musings yet.";
  } catch {
    if (!signal.aborted && dialog.open) status.textContent = "Couldn't load the musings.";
  }
}

trigger.addEventListener("click", openMusings);

function dismissMusings() {
  if (article.hidden) dialog.close();
  else showIndex();
}

closeButton.addEventListener("click", dismissMusings);
dialog.addEventListener("cancel", event => {
  event.preventDefault();
  dismissMusings();
});
list.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (
    !link || event.defaultPrevented || event.button !== 0 ||
    event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
  ) return;
  event.preventDefault();
  showPost(link);
});
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  request?.abort();
  trigger.focus({ preventScroll: true });
});
