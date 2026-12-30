const body = document.querySelector(".cs-body");
const menu = document.querySelector(".cs-menu");
const theme = /** @type {HTMLSelectElement | null} */ (document.querySelector("#theme"));

menu?.addEventListener("click", () => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  menu.setAttribute("aria-expanded", String(open));
  body?.toggleAttribute("data-nav-open", open);
});

const switcher = document.querySelector(".cs-switcher-button");
const switcherMenu = /** @type {HTMLElement | null} */ (document.querySelector(".cs-switcher-menu"));

switcher?.addEventListener("click", () => {
  const open = switcher.getAttribute("aria-expanded") !== "true";
  switcher.setAttribute("aria-expanded", String(open));
  if (switcherMenu) switcherMenu.hidden = !open;
});

for (const toggle of document.querySelectorAll(".cs-nav-toggle")) {
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    const pages = document.getElementById(toggle.getAttribute("aria-controls") ?? "");
    if (pages) pages.hidden = !open;
  });
}

theme?.addEventListener("change", () => {
  if (theme.value === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.dataset.theme = theme.value;
});
