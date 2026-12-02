const fallbackSocials = [
  { name: "beli", url: "https://beliapp.co/app/jerry12543" },
  { name: "github", url: "https://github.com/jerry12543" },
  { name: "linkedin", url: "https://linkedin.com/in/jerry-y-zhu" },
  { name: "instagram", url: "https://instagram.com/_jerryzhu_" },
  { name: "spotify", url: "https://open.spotify.com/user/jyz21b" },
  { name: "letterboxd", url: "https://letterboxd.com/jerry12543/" },
  { name: "chess.com", url: "https://www.chess.com/member/jerry12543" },
];
const socialGroups = [
  ["beli", "letterboxd", "spotify"],
  ["chess.com", "instagram", "github"],
];
let selectedSocialGroup = 0;
let hoveredSocialGroup = null;
let focusedSocialGroup = null;
let footerSocialData = [];

function renderFooterSocials() {
  const container = document.getElementById("footerSocials");
  container.replaceChildren();

  const displayedGroup = hoveredSocialGroup ?? focusedSocialGroup ?? selectedSocialGroup;
  const groupItems = socialGroups[displayedGroup]
    .map((name) => footerSocialData.find((social) => social.name === name))
    .filter(Boolean);

  groupItems.forEach((social) => {
    const link = document.createElement("a");
    link.href = social.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "footer-social-link";
    link.setAttribute("aria-label", social.name);

    const iconWrapper = document.createElement("span");
    iconWrapper.className = "social-icon";
    iconWrapper.setAttribute("aria-hidden", "true");
    if (social.icon) iconWrapper.innerHTML = social.icon;

    const nameSpan = document.createElement("span");
    nameSpan.className = "social-name";
    nameSpan.textContent = social.name;

    link.appendChild(iconWrapper);
    link.appendChild(nameSpan);
    container.appendChild(link);
  });

  document.querySelectorAll(".footer-social-category").forEach((button) => {
    const group = Number(button.dataset.socialGroup);
    button.classList.toggle("is-highlighted", group === displayedGroup);
    button.setAttribute("aria-pressed", String(group === selectedSocialGroup));
  });
}

const socialCategories = document.querySelector(".footer-social-categories");
socialCategories.addEventListener("pointerover", (event) => {
  const button = event.target.closest(".footer-social-category");
  if (!button) return;
  hoveredSocialGroup = Number(button.dataset.socialGroup);
  renderFooterSocials();
});
socialCategories.addEventListener("pointerleave", () => {
  hoveredSocialGroup = null;
  renderFooterSocials();
});
socialCategories.addEventListener("focusin", (event) => {
  const button = event.target.closest(".footer-social-category");
  if (!button) return;
  focusedSocialGroup = Number(button.dataset.socialGroup);
  renderFooterSocials();
});
socialCategories.addEventListener("focusout", (event) => {
  if (socialCategories.contains(event.relatedTarget)) return;
  focusedSocialGroup = null;
  renderFooterSocials();
});
socialCategories.addEventListener("click", (event) => {
  const button = event.target.closest(".footer-social-category");
  if (!button) return;
  selectedSocialGroup = Number(button.dataset.socialGroup);
  renderFooterSocials();
});

async function loadFooterSocials() {
  const scriptUrl = document.querySelector('script[src$="app.js"]')?.src;
  const dataUrl = scriptUrl
    ? new URL("data/socials.json", scriptUrl)
    : new URL("data/socials.json", document.baseURI);

  try {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    footerSocialData = await response.json();
  } catch (error) {
    console.error("Could not load data/socials.json; showing text links instead.", error);
    footerSocialData = fallbackSocials;
  }

  renderFooterSocials();
}

loadFooterSocials();

const modal = document.getElementById("wasteTimeModal");
const openBtn = document.getElementById("wasteTimeBtn");
const closeBtn = document.getElementById("modalClose");

openBtn.addEventListener("click", (e) => {
  e.preventDefault();
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
});

closeBtn.addEventListener("click", () => {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
});

const wasteTimeSection = document.querySelector(".waste-time-section");
const wasteTimeCopy = document.getElementById("wasteTimeCopy");
const wasteTimeVideo = openBtn.querySelector(".waste-time-video");
let scrollSyncFrame = 0;

function setWasteTimeCopyState(active) {
  openBtn.classList.toggle("is-copy-hovered", active);
}

wasteTimeCopy.addEventListener("pointerenter", (event) => {
  if (event.pointerType !== "touch") setWasteTimeCopyState(true);
});
wasteTimeCopy.addEventListener("pointerleave", (event) => {
  if (event.pointerType !== "touch") setWasteTimeCopyState(false);
});
document.documentElement.addEventListener("pointerleave", () => {
  setWasteTimeCopyState(true);
});
document.documentElement.addEventListener("pointerenter", () => {
  setWasteTimeCopyState(false);
});
window.addEventListener("blur", () => setWasteTimeCopyState(true));
window.addEventListener("focus", () => {
  setWasteTimeCopyState(
    !document.documentElement.matches(":hover") ||
      wasteTimeCopy.matches(":hover"),
  );
});

function getWasteTimeScrollProgress() {
  const scrollRange = wasteTimeSection.offsetHeight - window.innerHeight;
  if (scrollRange <= 0) return 0;

  const sectionTop = wasteTimeSection.getBoundingClientRect().top + window.scrollY;
  return Math.min(1, Math.max(0, (window.scrollY - sectionTop) / scrollRange));
}

function syncWasteTimeVideo() {
  scrollSyncFrame = 0;
  if (
    wasteTimeVideo.readyState < HTMLMediaElement.HAVE_METADATA ||
    !Number.isFinite(wasteTimeVideo.duration)
  ) {
    return;
  }

  const targetTime = getWasteTimeScrollProgress() * wasteTimeVideo.duration;
  const nextTime = Math.min(
    targetTime,
    Math.max(0, wasteTimeVideo.duration - 0.01),
  );
  if (Math.abs(wasteTimeVideo.currentTime - nextTime) > 0.04) {
    wasteTimeVideo.currentTime = nextTime;
  } else if (wasteTimeVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    openBtn.classList.add("is-video-ready");
  }
}

function queueWasteTimeVideoSync() {
  if (!scrollSyncFrame) {
    scrollSyncFrame = window.requestAnimationFrame(syncWasteTimeVideo);
  }
}

wasteTimeVideo.addEventListener("loadedmetadata", queueWasteTimeVideoSync);
wasteTimeVideo.addEventListener("loadeddata", queueWasteTimeVideoSync);
wasteTimeVideo.addEventListener("seeked", () => {
  openBtn.classList.add("is-video-ready");
  queueWasteTimeVideoSync();
});

window.addEventListener("scroll", queueWasteTimeVideoSync, { passive: true });
window.addEventListener("resize", queueWasteTimeVideoSync);
