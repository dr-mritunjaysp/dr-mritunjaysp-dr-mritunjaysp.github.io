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
].join(",");

const EASE_OUT = "cubic-bezier(.2,.8,.2,1)";

function countUp(element: HTMLElement) {
  const start = performance.now();
  const duration = 1200;
  const frame = (now: number) => {
    // Read the target each frame, because the live count can change meanwhile.
    const target = Number(element.dataset.count);
    const progress = Math.min(1, Math.max(0, (now - start) / duration));
    const value = Math.round(target * (1 - (1 - progress) ** 3));
    element.textContent = value.toLocaleString("en-US");
    if (progress < 1 && element.isConnected) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export function startMotion(root: ParentNode): () => void {
  if (
    !("IntersectionObserver" in window) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return () => {};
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

  root
    .querySelectorAll("[data-count],[data-bar],[data-tilt]")
    .forEach((element) => observer.observe(element));
  root.querySelectorAll(REVEAL_SELECTOR).forEach((element) => {
    // Anything already on screen has been seen, so it does not fade in again.
    if (element.getBoundingClientRect().top > window.innerHeight) {
      observer.observe(element);
    }
  });

  return () => observer.disconnect();
}
