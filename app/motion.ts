/**
 * Page motion. Content is always rendered visible: this only plays an entrance
 * the first time an element scrolls into view, so nothing depends on it.
 */
const REVEAL_SELECTOR = [
  ".section-heading",
  ".page-intro",
  ".news-row",
  ".update-card",
  ".publication-card",
  ".recognition-text",
  ".home-about",
  ".timeline article",
  ".detail-grid article",
  ".skill-card",
  ".award-card",
  ".achievement-card",
  ".news-cards article",
  ".social-panel",
  ".chart-card figcaption",
  ".course-card",
  ".project-feature-card",
  ".daily-mantra-card",
  ".travel-blog-grid .card",
].join(",");

/** Cards that catch a soft light under the pointer. */
const GLOW_SELECTOR =
  ".chart-card,.update-card,.award-card,.achievement-card,.skill-card,.project-feature-card,.course-card,.game-card,.daily-mantra-card,.detail-grid article,.timeline article";

const EASE_OUT = "cubic-bezier(.2,.8,.2,1)";

/** Copies the text of a data-copy button and says so on the button for a moment. */
function startCopy(): () => void {
  const copy = async (event: MouseEvent) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-copy]") : null;
    if (!button) return;
    const text = button.dataset.copy ?? "";
    let done = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Older browsers and embedded pages: copy from a hidden field instead.
      const field = document.createElement("textarea");
      field.value = text;
      field.style.cssText = "position:fixed;opacity:0";
      document.body.append(field);
      field.select();
      done = document.execCommand("copy");
      field.remove();
    }
    const label = button.querySelector("span");
    if (!label) return;
    label.textContent = done ? "Copied" : "Press Ctrl+C";
    button.classList.add("is-copied");
    window.setTimeout(() => {
      label.textContent = "Copy";
      button.classList.remove("is-copied");
    }, 1800);
  };
  document.addEventListener("click", copy);
  return () => document.removeEventListener("click", copy);
}

const counting = new WeakMap<HTMLElement, number>();

function countUp(element: HTMLElement, from = 0) {
  const start = performance.now();
  const duration = 2200;
  counting.set(element, start);
  element.textContent = from.toLocaleString("en-US");
  const frame = (now: number) => {
    // Read the target each frame, because the live count can change meanwhile.
    if (counting.get(element) !== start) return;
    const target = Number(element.dataset.count);
    const progress = Math.min(1, Math.max(0, (now - start) / duration));
    const value = Math.round(from + (target - from) * (1 - (1 - progress) ** 3));
    element.textContent = value.toLocaleString("en-US");
    if (progress < 1 && element.isConnected) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** One tooltip for every element with data-tip="value|label". */
function startTooltips(): () => void {
  const tip = document.createElement("div");
  tip.className = "chart-tip";
  tip.hidden = true;
  const value = document.createElement("strong");
  const label = document.createElement("span");
  tip.append(value, label);
  document.body.append(tip);
  let current: Element | null = null;

  const mark = (on: boolean) => {
    current?.classList.toggle("is-active", on);
    const node = current?.getAttribute("data-node");
    const chart = current?.closest(".network-chart");
    if (!chart || node == null) return;
    chart.classList.toggle("has-active", on);
    chart.querySelectorAll("line").forEach((line) => {
      const joined = line.dataset.a === node || line.dataset.b === node;
      line.classList.toggle("is-active", on && joined);
      if (!joined) return;
      const other = line.dataset.a === node ? line.dataset.b : line.dataset.a;
      chart.querySelector(`[data-node="${other}"]`)?.classList.toggle("is-near", on);
    });
  };
  const show = (event: Event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-tip]") : null;
    if (target !== current) {
      mark(false);
      current = target;
      mark(true);
    }
    tip.hidden = !target;
    if (!target) return;
    const [first, second] = (target.getAttribute("data-tip") ?? "").split("|");
    value.textContent = first;
    label.textContent = second;
    const box = target.getBoundingClientRect();
    const pointer = event instanceof PointerEvent;
    const x = pointer ? event.clientX : box.left + box.width / 2;
    const y = pointer ? event.clientY : box.top;
    const half = tip.offsetWidth / 2 + 8;
    tip.style.left = `${Math.min(window.innerWidth - half, Math.max(half, x))}px`;
    tip.style.top = `${y - tip.offsetHeight > 24 ? y - tip.offsetHeight - 16 : y + 24}px`;
  };
  const glow = (event: PointerEvent) => {
    const photo = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-portrait]") : null;
    if (photo) {
      // The photo turns a little towards the pointer.
      const box = photo.getBoundingClientRect();
      photo.style.setProperty("--tilt-x", `${(0.5 - (event.clientY - box.top) / box.height) * 16}deg`);
      photo.style.setProperty("--tilt-y", `${((event.clientX - box.left) / box.width - 0.5) * 16}deg`);
    }
    const card = event.target instanceof Element ? event.target.closest<HTMLElement>(GLOW_SELECTOR) : null;
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--glow-x", `${event.clientX - box.left}px`);
    card.style.setProperty("--glow-y", `${event.clientY - box.top}px`);
  };
  const hide = (event: KeyboardEvent) => {
    if (event.key === "Escape") tip.hidden = true;
  };
  document.addEventListener("pointermove", show);
  document.addEventListener("pointerdown", show);
  document.addEventListener("focusin", show);
  document.addEventListener("pointermove", glow, { passive: true });
  document.addEventListener("keydown", hide);
  return () => {
    mark(false);
    document.removeEventListener("pointermove", show);
    document.removeEventListener("pointerdown", show);
    document.removeEventListener("focusin", show);
    document.removeEventListener("pointermove", glow);
    document.removeEventListener("keydown", hide);
    tip.remove();
  };
}

export function startMotion(root: ParentNode): () => void {
  const stopTips = startTooltips();
  const stopCopy = startCopy();
  const stopTooltips = () => {
    stopTips();
    stopCopy();
  };
  if (
    !("IntersectionObserver" in window) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return stopTooltips;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        observer.unobserve(element);

        if (element.dataset.count) {
          countUp(element);
        } else if (element.hasAttribute("data-bar")) {
          element.animate([{ transform: "scaleX(0)" }, { transform: "none" }], {
            duration: 900,
            delay: order++ * 80,
            easing: EASE_OUT,
            fill: "backwards",
          });
        } else if (element.hasAttribute("data-rise")) {
          element.animate([{ transform: "scaleY(0)" }, { transform: "none" }], {
            duration: 800,
            delay: order++ * 45,
            easing: EASE_OUT,
            fill: "backwards",
          });
        } else if (element.hasAttribute("data-draw")) {
          element.animate(
            [{ clipPath: "inset(-10px 100% -10px 0)" }, { clipPath: "inset(-10px -10px -10px 0)" }],
            { duration: 1600, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" },
          );
        } else if (element.hasAttribute("data-pop")) {
          element.animate([{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], {
            duration: 600,
            delay: order++ * 50,
            easing: "cubic-bezier(.2,1.6,.4,1)",
            fill: "backwards",
          });
        } else if (element.hasAttribute("data-tilt")) {
          element.animate(
            [
              { transform: "perspective(900px) rotateY(-28deg) scale(.86)", opacity: 0 },
              { transform: "none", opacity: 1 },
            ],
            { duration: 900, easing: "cubic-bezier(.2,1.3,.4,1)", fill: "backwards" },
          );
        } else {
          element.animate(
            [
              { transform: "translateY(18px)", opacity: 0 },
              { transform: "none", opacity: 1 },
            ],
            {
              duration: 550,
              delay: Math.min(order++, 5) * 60,
              easing: EASE_OUT,
              fill: "backwards",
            },
          );
        }
      }
    },
    { threshold: 0.05 },
  );

  // The numbers under the name count up again each time they come back into view.
  const again = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const element = entry.target as HTMLElement;
      if (entry.isIntersecting) countUp(element);
      else counting.delete(element);
    }
  });
  // A new Google Scholar reading runs on from the old number.
  const changes = new MutationObserver((records) => {
    for (const { target, oldValue } of records) {
      const element = target as HTMLElement;
      if (oldValue !== null && oldValue !== element.dataset.count) countUp(element, Number(oldValue));
    }
  });
  changes.observe(root instanceof Document ? root.documentElement : root, {
    subtree: true,
    attributeFilter: ["data-count"],
    attributeOldValue: true,
  });
  root.querySelectorAll(".home-metrics [data-count]").forEach((element) => again.observe(element));

  root
    .querySelectorAll("[data-count],[data-bar],[data-tilt],[data-rise],[data-draw],[data-pop]")
    .forEach((element) => element.closest(".home-metrics") || observer.observe(element));
  root.querySelectorAll(REVEAL_SELECTOR).forEach((element) => {
    // Anything already on screen has been seen, so it does not fade in again.
    if (element.getBoundingClientRect().top > window.innerHeight) {
      observer.observe(element);
    }
  });

  return () => {
    observer.disconnect();
    again.disconnect();
    changes.disconnect();
    stopTooltips();
  };
}
