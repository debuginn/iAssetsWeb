const dialog = document.getElementById("channel-dialog");
const title = dialog.querySelector("#channel-title");
const hint = dialog.querySelector("#channel-hint");
const picture = dialog.querySelector(".channel-picture");
const save = dialog.querySelector("[download]");
let trigger;

function loadCode(link, name) {
  save.removeAttribute("href");
  save.setAttribute("aria-disabled", "true");
  picture.setAttribute("aria-busy", "true");
  hint.textContent = dialog.dataset.loading;

  // Replacing the image also invalidates responses from previous openings.
  const image = new Image();
  image.alt = name;
  image.onload = () => {
    if (!image.isConnected) return;
    picture.setAttribute("aria-busy", "false");
    hint.textContent = link.dataset.scan;
    save.href = link.href;
    save.removeAttribute("aria-disabled");
  };
  image.onerror = () => {
    if (!image.isConnected) return;
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = dialog.dataset.retry;
    retry.addEventListener("click", () => loadCode(link, name));
    picture.replaceChildren(retry);
    picture.setAttribute("aria-busy", "false");
    hint.textContent = dialog.dataset.failed;
  };
  picture.replaceChildren(image);
  image.src = link.href;
}

// The original links still work if scripts or native dialogs are unavailable.
if (typeof dialog.showModal === "function") {
  for (const link of document.querySelectorAll("a[data-code-name]")) {
    const name = link.dataset.codeName;
    const button = document.createElement("button");
    button.type = "button";
    button.className = link.className;
    button.title = name;
    button.dataset.channel = link.dataset.channel;
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", dialog.id);
    button.setAttribute("aria-label", link.getAttribute("aria-label"));
    button.append(...link.childNodes);
    link.replaceWith(button);
    button.addEventListener("click", () => {
      trigger = button;
      title.textContent = name;
      dialog.dataset.codeLayout = link.dataset.codeLayout || "";
      picture.style.setProperty("--code-ratio", link.dataset.ratio);
      loadCode(link, name);
      document.documentElement.classList.add("channel-dialog-open");
      dialog.showModal();
    });
  }
}

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  document.documentElement.classList.remove("channel-dialog-open");
  picture.replaceChildren();
  trigger?.focus({ preventScroll: true });
});
