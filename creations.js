const trigger = document.getElementById("creationsOpen");
const dialog = document.getElementById("creationsDialog");
const closeButton = document.getElementById("creationsClose");
const content = document.getElementById("creationsContent");
const status = document.getElementById("creationsStatus");
let portfolioRequest;

async function loadPortfolio() {
  status.textContent = "Loading...";

  try {
    const response = await fetch(trigger.href, { mode: "same-origin" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const sections = page.querySelectorAll("body > h1, body > h2, body > ul");
    if (!page.querySelector("body > ul")) throw new Error("Missing project list");

    for (const section of sections) {
      for (const link of section.querySelectorAll("a[href]")) {
        link.href = new URL(link.getAttribute("href"), response.url).href;
      }
    }

    content.append(...sections);
    status.hidden = true;
  } catch {
    const standalone = document.createElement("a");
    standalone.href = trigger.href;
    standalone.textContent = "Open the portfolio page";
    status.replaceChildren("Couldn't load the creations. ", standalone);
    portfolioRequest = null;
  }
}

trigger.addEventListener("click", (event) => {
  if (
    event.defaultPrevented || event.button !== 0 ||
    event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
  ) return;

  event.preventDefault();
  dialog.showModal();
  dialog.scrollTop = 0;
  portfolioRequest ??= loadPortfolio();
});

closeButton.addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  if (!dialog.open) trigger.focus({ preventScroll: true });
});
