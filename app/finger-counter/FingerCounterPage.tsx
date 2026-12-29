import { SeaHeading } from "../Sea";
import { sitePublicPath } from "../site-public-path";

export function FingerCounterPage() {
  return (
    <section className="finger-counter-page" aria-label="Animated finger counter">
      <SeaHeading eyebrow="Hand tracking" title="Finger Counter">
        Raise your fingers to the camera and see the total as an animated number.
      </SeaHeading>
      <div className="finger-counter-frame-shell">
        <iframe
          className="finger-counter-frame"
          src={sitePublicPath("/finger-counter-app/index.html?v=20260909-hand-precision")}
          title="Animated finger counter"
          allow="camera; fullscreen"
          allowFullScreen
          scrolling="no"
        />
      </div>
    </section>
  );
}
