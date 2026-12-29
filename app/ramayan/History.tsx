"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { kandDohas, past, stories, verseCounts } from "./storybook";
import { kands, parts } from "./story";

type Place = { n: number; k?: number; a?: number };

const hindi = (value: number) => value.toLocaleString("hi-IN");

/** The history of the Ramayan, its verse counts and every story, kand by kand. */
export function History({ episodes, onPlay, media }: { episodes: Place[]; onPlay: (position: number) => void; media: (file: string) => string }) {
  const [kand, setKand] = useState(1);
  const chapter = parts.map((part, order) => ({ part, text: stories[order] })).filter(({ part }) => part.kand === kand);

  // The episode in which a part of the story begins.
  const startOf = (from: number) => {
    let found = -1;
    episodes.forEach((item, position) => {
      if (item.k === kand && item.a !== undefined && (item.a <= from || found < 0)) found = position;
    });
    return found;
  };

  const play = (position: number) => {
    onPlay(position);
    document.querySelector(".rm-player")?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  return (
    <div className="rm-history" lang="hi">
      <h2>रामायण का इतिहास</h2>
      <dl className="rm-counts">
        {verseCounts.map((item) => (
          <div key={item.name}>
            <dt>{item.name}</dt>
            <dd>{hindi(item.n)}</dd>
          </div>
        ))}
      </dl>
      <p className="rm-count-note">
        यह श्रीरामचरितमानस की प्रचलित गिनती है। गिनने की रीति अलग होने पर संख्या बदलती है। एक दूसरी गणना में 9,388 चौपाइयाँ, 1,172 दोहे और कुल 10,902 छंद
        मिलते हैं।
      </p>

      <div className="rm-past">
        {past.map((item) => (
          <div key={item.title}>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        ))}
      </div>

      <h2>सातों काण्ड की कथाएँ</h2>
      <div className="rm-kands" role="group" aria-label="काण्ड चुनें">
        {kands.map((item, order) => (
          <button key={item.hi} type="button" aria-pressed={kand === order + 1} onClick={() => setKand(order + 1)}>
            <b>{item.hi}</b>
            <span>{hindi(kandDohas[order])} दोहे</span>
          </button>
        ))}
      </div>

      <ol className="rm-stories" key={kand}>
        {chapter.map(({ part, text }) => {
          const position = startOf(part.from);
          return (
            <li key={part.from}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={media(`${part.scene}.webp`)} alt="" loading="lazy" width={1280} height={720} onError={(event) => (event.currentTarget.hidden = true)} />
              <div>
                <h3>{part.hi}</h3>
                <p className="rm-range">
                  दोहा {hindi(part.from)} से {hindi(part.to)}
                </p>
                <p>{text}</p>
                {position >= 0 && (
                  <button type="button" onClick={() => play(position)}>
                    <Play aria-hidden="true" /> यह कथा सुनें
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
