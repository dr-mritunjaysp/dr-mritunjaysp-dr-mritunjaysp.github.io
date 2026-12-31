/**
 * The journey to the galaxy for the two apps that are not part of this Next.js site: AI Canvas and ScholarResume.
 * "npm run build" turns this file into public/sea-banner.js.
 */
import { startSea } from "./sea-scene";

const site = new URL(".", (document.currentScript as HTMLScriptElement).src).href;

const style = document.createElement("style");
style.textContent = `
  .sea-host { isolation: isolate; }
  .sea-host > .sea-banner { position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; background: #050a20; }
  .sea-host > .sea-banner canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
  .sea-host > .sea-banner::after { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(4, 8, 30, .7) 20%, rgba(5, 10, 34, .35) 58%, transparent 85%); content: ""; }
  @media (max-width: 860px) { .sea-host > .sea-banner::after { background: rgba(4, 8, 30, .5); } }
`;
document.head.append(style);

let stop = () => {};
let host: Element | null = null;

function place() {
  // AI Canvas start screen, or the opening of the ScholarResume home page.
  const next = document.querySelector("#intro, main section.overflow-hidden.bg-slate-950:has(h1)");
  if (next === host) return;
  stop();
  stop = () => {};
  host = next;
  if (!host) return;
  const banner = document.createElement("span");
  const canvas = document.createElement("canvas");
  banner.className = "sea-banner";
  banner.setAttribute("aria-hidden", "true");
  banner.append(canvas);
  host.classList.add("sea-host");
  host.append(banner);
  stop = startSea(canvas, "banner", (name) => `${site}media/${name}.webp`);
}

place();
new MutationObserver(place).observe(document.body, { childList: true, subtree: true });
