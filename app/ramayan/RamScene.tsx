import type { CSSProperties } from "react";
import { sitePublicPath } from "../site-public-path";

const figures = [
  { name: "ram", src: "/media/ram.webp", alt: "Lord Ram standing on a lotus with his bow and arrows" },
  { name: "hanuman", src: "/media/hanuman.webp", alt: "Hanuman Ji standing on a lotus with folded hands beside his golden mace" },
] as const;

/** Lord Ram on the left and Hanuman Ji on the right, floating above the waves of the Ramayan page. */
export function RamScene() {
  return (
    <div className="ram-scene">
      {figures.map(({ name, src, alt }) => (
        <div key={name} className={`ram-figure is-${name}`}>
          <span className="ram-rays" aria-hidden="true" />
          <span className="ram-halo" aria-hidden="true" />
          <div className="ram-float">
            <img src={sitePublicPath(src)} alt={alt} loading="lazy" />
            <span className="ram-blessing" aria-hidden="true" />
          </div>
          <span className="ram-lights" aria-hidden="true">
            {Array.from({ length: 10 }, (_, index) => (
              <i key={index} style={{ "--at": `${(index * 37 + 9) % 92}%`, "--wait": `${-index * 0.83}s`, "--drift": `${((index * 53) % 60) - 30}px` } as CSSProperties} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
