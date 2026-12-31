import type { CSSProperties } from "react";
import { LotusStem } from "../LotusStem";
import { sitePublicPath } from "../site-public-path";

const figures = [
  { name: "ram", src: "/media/ram-dhanush.webp", alt: "Lord Ram seated on a lotus with his strung bow, turned towards Hanuman Ji and holding out his hand to bless him" },
  { name: "hanuman", src: "/media/hanuman-gada.webp", alt: "Hanuman Ji seated on a lotus with his mace behind him, turned towards Lord Ram with folded hands and saying his name" },
] as const;

/** Lord Ram on the left and Hanuman Ji on the right, floating above the waves of the Ramayan page. */
export function RamScene() {
  return (
    <div className="ram-scene">
      {figures.map(({ name, src, alt }) => (
        <div key={name} className={`ram-figure is-${name}`}>
          <span className="ram-rays" aria-hidden="true" />
          <span className="ram-halo" aria-hidden="true" />
          <img className="ram-leaves" src={sitePublicPath("/media/lotus-leaves.webp")} alt="" width={1000} height={160} loading="lazy" />
          <div className="ram-float">
            <LotusStem />
            <img src={sitePublicPath(src)} alt={alt} loading="lazy" />
            {name === "hanuman" && (
              <>
                <img className="ram-mouth" src={sitePublicPath("/media/hanuman-side-mouth-1.webp")} alt="" />
                <img className="ram-mouth is-open" src={sitePublicPath("/media/hanuman-side-mouth-2.webp")} alt="" />
                <span className="ram-word" lang="hi" aria-hidden="true">राम</span>
              </>
            )}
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
