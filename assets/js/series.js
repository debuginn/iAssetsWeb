const section = document.querySelector("#stories");
// The shared theme renders static menus. Add this homepage shortcut only
// when the current language has published episodes and the series is enabled.
for (const features of document.querySelectorAll('header a[data-i18n="navFeatures"]')) {
  const shortcut = document.createElement("a");
  shortcut.href = "#stories";
  shortcut.textContent = section.dataset.navLabel;
  features.after(shortcut);
}
const rail = section.querySelector(".rail");
const cards = Array.from(rail.children);
const controls = section.querySelector(".turn");
const [prev, next] = controls.querySelectorAll("button");
const count = controls.querySelector("output");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let active = null;
let timer;

// Clamp targets to the last scrollable position, including a partially visible card.
function positions() {
  const max = rail.scrollWidth - rail.clientWidth;
  const start = cards[0].offsetLeft;
  return cards.map((card) => Math.min(max, card.offsetLeft - start));
}
function update() {
  const max = rail.scrollWidth - rail.clientWidth;
  controls.hidden = max <= 1;
  if (controls.hidden) return;
  prev.disabled = rail.scrollLeft < 1;
  next.disabled = rail.scrollLeft >= max - 1;
  const visible = cards.flatMap((card, index) => {
    const middle = card.offsetLeft + card.offsetWidth / 2 - rail.scrollLeft;
    return middle >= 0 && middle <= rail.clientWidth ? [index + 1] : [];
  });
  if (!visible.length) return;
  const range =
    visible.length === 1 ? visible[0] : visible[0] + "–" + visible.at(-1);
  const label = range + " / " + cards.length;
  if (count.textContent !== label) count.textContent = label;
}
function step(direction) {
  const targets = positions();
  if (direction < 0) targets.reverse();
  const to = targets.find((x) => (x - rail.scrollLeft) * direction > 1);
  if (to !== undefined)
    rail.scrollTo({
      left: to,
      behavior: reduced.matches ? "instant" : "smooth",
    });
}
prev.onclick = () => step(-1);
next.onclick = () => step(1);
rail.addEventListener("scroll", update, { passive: true });
new ResizeObserver(update).observe(rail);
update();

function close(restore = false) {
  if (!active) return;
  const { card, link, tools, frame } = active;
  clearTimeout(timer);
  observer.unobserve(card);
  frame.remove();
  tools.remove();
  card.classList.remove("active");
  link.hidden = false;
  active = null;
  if (restore) link.focus({ preventScroll: true });
}

// Cross-origin iframes may emit load even on errors. Keep the original link
// and reload available regardless of the event, and give a hint on timeout.
function load() {
  const { card, link, tools } = active;
  active.frame?.remove();
  clearTimeout(timer);
  const message = tools.querySelector("[role=status]");
  message.hidden = true;
  const frame = document.createElement("iframe");
  frame.allowFullscreen = true;
  frame.allow = "fullscreen; picture-in-picture; encrypted-media";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.title = card.querySelector("strong").textContent;
  frame.src = link.dataset.embed;
  frame.onload = () => {
    if (active?.frame === frame) clearTimeout(timer);
  };
  frame.onerror = () => {
    message.hidden = false;
  };
  timer = setTimeout(() => {
    message.hidden = false;
  }, 15000);
  active.frame = frame;
  card.querySelector(".sheet").prepend(frame);
}
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (
      entry.target === active?.card &&
      !entry.isIntersecting &&
      !document.fullscreenElement
    )
      close();
  }
});
rail.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-embed]");
  if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
    return;
  event.preventDefault();
  close();
  const card = link.closest(".episode");
  const tools = document.createElement("div");
  tools.className = "tools";
  tools.append(section.querySelector("template").content.cloneNode(true));
  tools.querySelector("a").href = link.href;
  tools.querySelector("[data-close]").onclick = () => close(true);
  tools.querySelector("[data-reload]").onclick = load;
  card.querySelector(".sheet").append(tools);
  active = { card, link, tools };
  card.classList.add("active");
  link.hidden = true;
  load();
  card.scrollIntoView({
    block: "nearest",
    inline: "nearest",
    behavior: "instant",
  });
  active.frame.focus({ preventScroll: true });
  observer.observe(card);
});
rail.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && active) {
    close(true);
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const index = cards.indexOf(event.target.closest(".episode"));
  const target = {
    Home: 0,
    End: cards.length - 1,
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
  }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  const card = cards[Math.max(0, Math.min(cards.length - 1, target))];
  card.querySelector("a:not([hidden]),iframe").focus({ preventScroll: true });
  card.scrollIntoView({
    block: "nearest",
    inline: "center",
    behavior: "instant",
  });
});
window.addEventListener("pagehide", () => close());
