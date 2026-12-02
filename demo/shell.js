const body = document.querySelector(".cs-body");
const menu = document.querySelector(".cs-menu");
const theme = /** @type {HTMLSelectElement | null} */ (document.querySelector("#theme"));

menu?.addEventListener("click", () => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  menu.setAttribute("aria-expanded", String(open));
  body?.toggleAttribute("data-nav-open", open);
});

theme?.addEventListener("change", () => {
  if (theme.value === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.dataset.theme = theme.value;
});
