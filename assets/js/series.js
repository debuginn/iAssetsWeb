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
let focusTimer;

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


// Only visible episodes create third-party connections. A frame is removed
// when it leaves the viewport, including during horizontal scrolling.
function unload(card) {
  const cover = card.querySelector(".cover");
  if (cover) cover.hidden = false;
  card.classList.remove("engaged", "preview");
  if (active === card) active = null;
  card.querySelector("iframe")?.remove();
}
function mount(card, preview = false) {
  const frame = document.createElement("iframe");
  const cover = card.querySelector(".cover");
  const url = new URL(card.dataset.player);
  if (preview) {
    frame.addEventListener("load", () => {
      if (frame.isConnected && active !== card) card.classList.add("preview");
    }, {once: true});
  } else if (cover) {
    cover.hidden = true;
    card.classList.add("engaged");
    url.searchParams.set("autoplay", "1");
  }
  frame.src = url.href;
  frame.title = card.dataset.title;
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allow = "fullscreen; picture-in-picture; encrypted-media";
  if (cover && !preview) frame.allow += "; autoplay";
  frame.allowFullscreen = true;
  card.querySelector(".window").append(frame);
  if (cover && !preview) frame.focus({preventScroll:true});
}
function readFocus() {
  const frame = document.activeElement;
  if (frame?.tagName !== "IFRAME" || !rail.contains(frame)) return;
  const card = frame.closest(".episode");
  if (active === card) return;
  // No cross-origin access. Moving focus to another player resets the last
  // one, since the platform does not expose a shared playback state.
  if (active) {
    const previous = active;
    unload(previous);
    if (!previous.querySelector(".cover")) mount(previous);
  }
  // Cross-origin media state is unavailable. Keep an interacted player
  // visible even if the user has only focused or paused it.
  const cover = card.querySelector(".cover");
  if (cover) cover.hidden = true;
  card.classList.remove("preview");
  card.classList.add("engaged");
  active = card;
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const card = entry.target;
    if (entry.isIntersecting && !card.querySelector("iframe, .cover")) mount(card);
    if (!entry.isIntersecting && !card.contains(document.fullscreenElement)) unload(card);
  }
  // Direct focus switches between frames do not always fire window.blur.
  clearInterval(focusTimer);
  if (rail.querySelector("iframe")) focusTimer = setInterval(readFocus, 160);
});
window.addEventListener("blur", () => setTimeout(readFocus, 0));
const hover = matchMedia("(hover: hover) and (pointer: fine)");
for (const card of cards) {
  const cover = card.querySelector(".cover");
  if (!cover) continue;
  cover.hidden = false;
  card.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse" || !hover.matches ||
        card.querySelector("iframe") || cover === document.activeElement) return;
    mount(card, true);
  });
  card.addEventListener("pointerleave", () => {
    readFocus();
    if (active !== card && !card.contains(document.fullscreenElement)) unload(card);
  });
  cover.addEventListener("focus", () => {
    if (active !== card) unload(card);
  });
  cover.addEventListener("click", () => {
    unload(card);
    if (active) unload(active);
    active = card;
    mount(card);
  });
}
function watch() {
  for (const card of cards) if (card.dataset.player) observer.observe(card);
}
watch();
window.addEventListener("pagehide", () => {
  observer.disconnect();
  clearInterval(focusTimer);
  cards.forEach(unload);
});
window.addEventListener("pageshow", e => { if (e.persisted) watch(); });
rail.addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey || !cards.length) return;
  if (e.key === "Home" || e.key === "End") {
    e.preventDefault();
    rail.scrollTo({left:e.key === "Home" ? 0 : rail.scrollWidth, behavior: "instant"});
  } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    step(e.key === "ArrowLeft" ? -1 : 1);
  }
});
