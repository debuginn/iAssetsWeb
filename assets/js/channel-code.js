const dialog = document.getElementById("channel-dialog");
const title = dialog.querySelector("#channel-title");
const hint = dialog.querySelector("#channel-hint");
const picture = dialog.querySelector(".channel-picture");
const save = dialog.querySelector("[download]");
let trigger;

// The original links still work if scripts or native dialogs are unavailable.
if (typeof dialog.showModal === "function") {
  for (const link of document.querySelectorAll("a.channel-code")) {
    const name = link.querySelector(".activity-channel-name").textContent;
    const button = document.createElement("button");
    button.type = "button";
    button.className = link.className;
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", dialog.id);
    button.setAttribute("aria-label", name + "，查看关注码");
    button.append(...link.childNodes);
    link.replaceWith(button);
    button.addEventListener("click", () => {
      trigger = button;
      title.textContent = name;
      save.href = link.href;
      picture.style.aspectRatio = link.dataset.ratio;
      hint.textContent = "正在加载关注码…";
      // Each opening owns its image. Late responses must not replace another code.
      const image = new Image();
      image.alt = name + "关注码";
      image.onload = () => {
        if (image.isConnected) hint.textContent = "用 " + link.dataset.app + " 扫一扫";
      };
      image.onerror = () => {
        if (image.isConnected) hint.textContent = "图片加载失败，请稍后重试";
      };
      picture.replaceChildren(image);
      image.src = link.href;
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
