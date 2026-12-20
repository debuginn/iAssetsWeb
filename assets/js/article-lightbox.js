const dialog = document.getElementById("article-lightbox");
const photo = dialog.querySelector("img");
const zoom = dialog.querySelector("[aria-pressed]");
let trigger;

// Leave inline images and Markdown links alone. Without dialog support the
// original figures remain readable, with no navigation to the raw image.
if (typeof dialog.showModal === "function") {
  for (const image of document.querySelectorAll(".article-body figure > img")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "article-image";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", dialog.id);
    if (!image.alt) button.setAttribute("aria-label", dialog.getAttribute("aria-label"));
    image.replaceWith(button);
    button.append(image);
    button.addEventListener("click", () => {
      trigger = button;
      photo.alt = image.alt;
      photo.src = image.currentSrc || image.src;
      document.documentElement.classList.add("article-lightbox-open");
      dialog.showModal();
    });
  }
}

function toggleZoom(event) {
  const before = photo.getBoundingClientRect();
  const x = event.target === photo ? (event.clientX - before.left) / before.width : 0.5;
  const y = event.target === photo ? (event.clientY - before.top) / before.height : 0.5;
  const expanded = dialog.classList.toggle("is-zoomed");
  zoom.setAttribute("aria-pressed", String(expanded));
  if (expanded) {
    // Keep the detail the reader selected in view when switching to native size.
    const after = photo.getBoundingClientRect();
    dialog.scrollBy(after.left + x * after.width - dialog.clientWidth / 2,
                    after.top + y * after.height - dialog.clientHeight / 2);
  }
}

zoom.addEventListener("click", toggleZoom);
photo.addEventListener("click", toggleZoom);
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  document.documentElement.classList.remove("article-lightbox-open");
  dialog.classList.remove("is-zoomed");
  zoom.setAttribute("aria-pressed", "false");
  photo.removeAttribute("src");
  trigger?.focus({ preventScroll: true });
});
