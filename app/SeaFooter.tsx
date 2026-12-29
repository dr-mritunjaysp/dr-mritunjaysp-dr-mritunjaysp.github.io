"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { LottieIcon } from "./LottieIcon";

const footerFish = [
  {
    top: "34%",
    size: "38px",
    duration: "112s",
    delay: "-38s",
    from: "-8vw",
    midA: "34vw",
    midB: "67vw",
    midC: "91vw",
    to: "108vw",
    face: 1,
    driftY: "15px",
    riseY: "-12px",
    opacity: 0.86,
    filter: "hue-rotate(18deg) saturate(1.22)",
    playback: 0.28,
  },
  {
    top: "52%",
    size: "32px",
    duration: "136s",
    delay: "-84s",
    from: "108vw",
    midA: "72vw",
    midB: "39vw",
    midC: "13vw",
    to: "-8vw",
    face: -1,
    driftY: "12px",
    riseY: "-9px",
    opacity: 0.8,
    filter: "hue-rotate(150deg) saturate(1.18) brightness(1.06)",
    playback: 0.24,
  },
  {
    top: "44%",
    size: "44px",
    duration: "128s",
    delay: "-12s",
    from: "-12vw",
    midA: "29vw",
    midB: "62vw",
    midC: "89vw",
    to: "112vw",
    face: 1,
    driftY: "18px",
    riseY: "-15px",
    opacity: 0.92,
    filter: "hue-rotate(285deg) saturate(1.16)",
    playback: 0.3,
  },
  {
    top: "62%",
    size: "34px",
    duration: "104s",
    delay: "-62s",
    from: "110vw",
    midA: "76vw",
    midB: "43vw",
    midC: "16vw",
    to: "-10vw",
    face: -1,
    driftY: "12px",
    riseY: "-9px",
    opacity: 0.82,
    filter: "hue-rotate(55deg) saturate(1.24) brightness(1.03)",
    playback: 0.26,
  },
  {
    top: "29%",
    size: "30px",
    duration: "148s",
    delay: "-111s",
    from: "104vw",
    midA: "69vw",
    midB: "38vw",
    midC: "12vw",
    to: "-9vw",
    face: -1,
    driftY: "9px",
    riseY: "-9px",
    opacity: 0.78,
    filter: "hue-rotate(215deg) saturate(1.08)",
    playback: 0.22,
  },
  {
    top: "72%",
    size: "40px",
    duration: "119s",
    delay: "-47s",
    from: "-10vw",
    midA: "31vw",
    midB: "63vw",
    midC: "87vw",
    to: "106vw",
    face: 1,
    driftY: "15px",
    riseY: "-12px",
    opacity: 0.84,
    filter: "hue-rotate(325deg) saturate(1.12) brightness(1.04)",
    playback: 0.27,
  },
  {
    top: "39%",
    size: "49px",
    duration: "98s",
    delay: "-23s",
    from: "-15vw",
    midA: "25vw",
    midB: "58vw",
    midC: "83vw",
    to: "115vw",
    face: 1,
    driftY: "21px",
    riseY: "-18px",
    opacity: 0.94,
    filter: "hue-rotate(200deg) saturate(1.3) brightness(1.1)",
    playback: 0.32,
  },
  {
    top: "57%",
    size: "36px",
    duration: "142s",
    delay: "-75s",
    from: "106vw",
    midA: "70vw",
    midB: "35vw",
    midC: "10vw",
    to: "-12vw",
    face: -1,
    driftY: "15px",
    riseY: "-12px",
    opacity: 0.87,
    filter: "hue-rotate(80deg) saturate(1.2)",
    playback: 0.25,
  },
  {
    top: "48%",
    size: "42px",
    duration: "110s",
    delay: "-50s",
    from: "-10vw",
    midA: "33vw",
    midB: "66vw",
    midC: "90vw",
    to: "110vw",
    face: 1,
    driftY: "12px",
    riseY: "-9px",
    opacity: 0.9,
    filter: "hue-rotate(340deg) saturate(1.25)",
    playback: 0.29,
  },
  {
    top: "32%",
    size: "28px",
    duration: "130s",
    delay: "-95s",
    from: "105vw",
    midA: "68vw",
    midB: "36vw",
    midC: "14vw",
    to: "-6vw",
    face: -1,
    driftY: "9px",
    riseY: "-6px",
    opacity: 0.76,
    filter: "hue-rotate(160deg) saturate(1.1)",
    playback: 0.21,
  },
  {
    top: "67%",
    size: "48px",
    duration: "105s",
    delay: "-15s",
    from: "-12vw",
    midA: "28vw",
    midB: "60vw",
    midC: "85vw",
    to: "112vw",
    face: 1,
    driftY: "18px",
    riseY: "-15px",
    opacity: 0.95,
    filter: "hue-rotate(40deg) saturate(1.35) brightness(1.05)",
    playback: 0.31,
  },
  {
    top: "41%",
    size: "71px",
    duration: "46s",
    delay: "-9s",
    from: "0",
    midA: "0",
    midB: "0",
    midC: "0",
    to: "0",
    face: 1,
    driftY: "12px",
    riseY: "-12px",
    opacity: 0.95,
    filter: "hue-rotate(95deg) saturate(1.28) brightness(1.08)",
    playback: 0.23,
    wander: true,
  },
];

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Carries a creature across the sea. Every creature is drawn facing right. */
function Swimmer({
  name,
  top,
  size,
  duration,
  delay,
  rest,
  left = false,
  children,
}: {
  name: string;
  top: string;
  size: number;
  duration: number;
  delay: number;
  /** Where it stays for visitors who turned motion off. */
  rest: string;
  left?: boolean;
  children: ReactNode;
}) {
  const style: Vars = {
    top,
    "--size": `${size}px`,
    "--duration": `${duration}s`,
    "--delay": `${delay}s`,
    "--rest": rest,
  };
  return (
    <span className={`sea-swimmer sea-${name} ${left ? "is-left" : ""}`} style={style}>
      <span className="sea-bob">{children}</span>
    </span>
  );
}

function Whale() {
  return (
    <svg viewBox="0 0 200 110">
      <g className="sea-tail" style={{ transformOrigin: "44px 62px" }}>
        <path fill="#27517f" d="M52 56C36 52 26 42 22 26c-2-6-12-8-18-6 0 14 8 24 18 28-8 4-14 12-14 24 8 0 16-4 20-12 8 8 18 12 28 10Z" />
      </g>
      <path fill="#2f6299" d="M40 60C58 30 100 16 142 22c34 5 52 26 52 44 0 22-28 34-64 34-40 0-74-14-90-40Z" />
      <path fill="#dcebf7" d="M193 72c-6 18-32 28-63 28-22 0-44-5-60-14 40 6 88 4 123-14Z" />
      <g stroke="#a9c6df" strokeWidth="2" fill="none">
        <path d="M112 90c22 2 46-1 66-9M104 95c20 3 42 1 60-5" />
      </g>
      <path className="sea-fin" style={{ transformOrigin: "116px 76px" }} fill="#234a75" d="M108 74c12-2 22 2 24 8-6 14-18 24-32 26 2-12 2-22 8-34Z" />
      <circle cx="164" cy="58" r="4.5" fill="#fff" />
      <circle cx="165" cy="58" r="2.6" fill="#10243a" />
      <g className="sea-spout" fill="none" stroke="#d8f3ff" strokeWidth="4" strokeLinecap="round">
        <path d="M134 18V8M134 8c-2-6-10-6-12-1M134 8c2-6 10-6 12-1" />
      </g>
    </svg>
  );
}

function Dolphin() {
  return (
    <svg viewBox="0 0 160 80">
      <g className="sea-tail" style={{ transformOrigin: "34px 48px" }}>
        <path fill="#5d87a8" d="M40 44C26 42 16 34 6 34c2 8 8 12 14 14-6 4-10 10-10 18 12-2 22-8 32-14Z" />
      </g>
      <path fill="#7ba6c6" d="M32 48C48 26 76 16 104 20c14 2 24 10 30 18l20 6c3 2 2 6-2 6l-20 2c-14 10-34 14-54 12-18-2-34-8-46-16Z" />
      <path fill="#6893b4" d="M82 20c-2-8-10-14-20-16 4 8 4 14 4 22Z" />
      <path fill="#e4f0f8" d="M152 50l-20 2c-14 10-34 14-54 12 22-2 40-10 54-18Z" />
      <path className="sea-fin" style={{ transformOrigin: "96px 52px" }} fill="#5d87a8" d="M92 50c8 0 14 2 16 6-6 8-14 12-24 14 2-8 4-14 8-20Z" />
      <circle cx="124" cy="38" r="2.6" fill="#10243a" />
    </svg>
  );
}

function Turtle() {
  return (
    <svg viewBox="0 0 130 90">
      <path className="sea-fin" style={{ transformOrigin: "32px 56px" }} fill="#5e9a5b" d="M36 52C24 56 14 66 10 78c12 0 24-6 32-18Z" />
      <path fill="#5e9a5b" d="M26 48 10 44c4 8 10 10 18 10Z" />
      <ellipse cx="112" cy="42" rx="15" ry="11" fill="#72b06c" />
      <circle cx="117" cy="38" r="2.4" fill="#10243a" />
      <path fill="#e8d9a0" d="M26 54c18 12 56 12 74-2l-4 8c-18 10-48 10-66 0Z" />
      <path fill="#8a6a3b" d="M24 52C28 26 46 14 64 14s36 14 38 38c-20 10-58 10-78 0Z" />
      <g fill="#b08a4e">
        <path d="m56 22 16 0 6 12-8 10H58l-8-10Z" />
        <path d="m44 28 4 8-8 12-10-2c2-8 7-14 14-18ZM84 28l-2 8 6 12 10-2c-2-8-7-14-14-18Z" />
      </g>
      <path className="sea-paddle" style={{ transformOrigin: "84px 54px" }} fill="#72b06c" d="M78 52c12 0 20 4 22 10-6 14-20 22-36 24 2-14 6-26 14-34Z" />
    </svg>
  );
}

function Manta() {
  return (
    <svg viewBox="0 0 150 80">
      <path fill="none" stroke="#3b4c7c" strokeWidth="3" strokeLinecap="round" d="M46 42C30 40 18 46 4 42" />
      <path className="sea-wing" style={{ transformOrigin: "84px 40px" }} fill="#4b5f98" d="M44 42C56 26 62 10 78 2c4 14 16 24 34 32l-6 12Z" />
      <path className="sea-wing is-low" style={{ transformOrigin: "84px 42px" }} fill="#41538a" d="M44 42c12 14 20 28 36 36 2-14 14-24 32-32Z" />
      <path fill="#5a70ac" d="M42 42c20-12 52-16 78-8l12-4-4 9c2 2 2 4 0 6l4 9-12-4c-26 8-58 4-78-8Z" />
      <circle cx="116" cy="37" r="2.4" fill="#fff" />
    </svg>
  );
}

function Puffer() {
  return (
    <svg viewBox="0 0 90 80">
      <path className="sea-tail" style={{ transformOrigin: "20px 40px" }} fill="#e08a2e" d="M22 40 4 28c4 8 4 16 0 24Z" />
      <g fill="#d99a35">
        <path d="m30 14 2-10 6 8ZM48 9l5-9 3 10ZM64 16l9-6-2 11ZM30 66l2 10 6-8ZM48 71l5 9 3-10ZM64 64l9 6-2-11Z" />
      </g>
      <circle cx="50" cy="40" r="31" fill="#f4bf4f" />
      <path fill="#fff3d2" d="M22 52a31 31 0 0 0 56 0c-16 8-40 8-56 0Z" />
      <path className="sea-fin" style={{ transformOrigin: "42px 44px" }} fill="#e08a2e" d="M42 38 26 46l16 10Z" />
      <circle cx="66" cy="33" r="6" fill="#fff" />
      <circle cx="68" cy="33" r="3" fill="#10243a" />
      <path fill="none" stroke="#a75f16" strokeWidth="2.5" strokeLinecap="round" d="M74 47c-3 2-6 2-8 0" />
    </svg>
  );
}

function Octopus() {
  return (
    <svg viewBox="0 0 120 110">
      <g fill="none" stroke="#c4527f" strokeWidth="9" strokeLinecap="round">
        <path className="sea-arm" style={{ transformOrigin: "40px 66px" }} d="M40 66C30 82 22 84 10 82" />
        <path className="sea-arm is-late" style={{ transformOrigin: "48px 70px" }} d="M48 70c-4 16-10 26-24 30" />
        <path className="sea-arm" style={{ transformOrigin: "60px 72px" }} d="M58 72c2 14-2 24-10 32" />
        <path className="sea-arm is-late" style={{ transformOrigin: "68px 72px" }} d="M68 72c0 14 6 24 14 32" />
        <path className="sea-arm" style={{ transformOrigin: "76px 68px" }} d="M76 68c4 16 12 26 24 28" />
        <path className="sea-arm is-late" style={{ transformOrigin: "82px 64px" }} d="M82 64c8 14 16 18 28 14" />
      </g>
      <path fill="#dd6b98" d="M60 6c24 0 36 18 34 38-1 14-8 20-10 30H36c-2-10-9-16-10-30C24 24 36 6 60 6Z" />
      <g fill="#eb93b5">
        <circle cx="42" cy="26" r="4" />
        <circle cx="52" cy="17" r="3" />
        <circle cx="78" cy="22" r="4" />
      </g>
      <circle cx="49" cy="46" r="7" fill="#fff" />
      <circle cx="71" cy="46" r="7" fill="#fff" />
      <circle cx="50" cy="47" r="3.4" fill="#10243a" />
      <circle cx="72" cy="47" r="3.4" fill="#10243a" />
      <path fill="none" stroke="#93305a" strokeWidth="2.5" strokeLinecap="round" d="M53 60c4 4 10 4 14 0" />
    </svg>
  );
}

function Seahorse() {
  return (
    <svg viewBox="0 0 70 120">
      <path fill="none" stroke="#e39a2f" strokeWidth="9" strokeLinecap="round" d="M34 78c2 14-2 24-12 26-9 1-12-10-4-12" />
      <path className="sea-fin" style={{ transformOrigin: "24px 58px" }} fill="#ffd98a" d="M26 48 10 56l16 14Z" />
      <path fill="#f3b148" d="M28 14c12-8 26 0 26 12l12 4c3 2 2 6-2 6l-14 1c-4 5-4 8 0 14 6 12-2 30-14 32-12-2-18-16-14-30 3-10 4-14 0-22-2-7 0-13 6-17Z" />
      <path fill="#e39a2f" d="m26 14 0-10 7 6 4-9 5 9 7-5-2 11Z" />
      <g stroke="#d98f22" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M29 50h18M28 58h22M28 66h20" />
      </g>
      <circle cx="44" cy="24" r="3" fill="#10243a" />
    </svg>
  );
}

function Crab() {
  return (
    <svg viewBox="0 0 110 70">
      <g stroke="#b83b27" strokeWidth="5" fill="none" strokeLinecap="round">
        <path className="sea-leg" style={{ transformOrigin: "34px 48px" }} d="M34 48 16 52l-6 12M36 54 24 60l-2 8" />
        <path className="sea-leg is-late" style={{ transformOrigin: "76px 48px" }} d="m76 48 18 4 6 12M74 54l12 6 2 8" />
        <path d="M32 38 18 28M78 38l14-10M46 26v-8M64 26v-8" />
      </g>
      <path className="sea-claw" style={{ transformOrigin: "18px 28px" }} fill="#e2553b" d="M20 30C6 30 2 18 8 8c2 6 6 8 10 8 0-4 2-8 6-10 6 8 4 22-4 24Z" />
      <path className="sea-claw is-late" style={{ transformOrigin: "92px 28px" }} fill="#e2553b" d="M90 30c14 0 18-12 12-22-2 6-6 8-10 8 0-4-2-8-6-10-6 8-4 22 4 24Z" />
      <ellipse cx="55" cy="44" rx="29" ry="19" fill="#e2553b" />
      <circle cx="46" cy="16" r="6" fill="#fff" />
      <circle cx="64" cy="16" r="6" fill="#fff" />
      <circle cx="47" cy="16" r="3" fill="#10243a" />
      <circle cx="65" cy="16" r="3" fill="#10243a" />
      <path fill="none" stroke="#8f2a18" strokeWidth="2.5" strokeLinecap="round" d="M47 48c5 5 11 5 16 0" />
    </svg>
  );
}

function Starfish() {
  return (
    <svg viewBox="0 0 60 58">
      <path fill="#ef7d4d" stroke="#ef7d4d" strokeWidth="7" strokeLinejoin="round" d="m30 7 6 16 17 1-13 11 4 17-14-9-14 9 4-17L7 24l17-1Z" />
      <g fill="#ffc3a2">
        <circle cx="30" cy="31" r="3" />
        <circle cx="30" cy="16" r="2" />
        <circle cx="44" cy="27" r="2" />
        <circle cx="38" cy="43" r="2" />
        <circle cx="22" cy="43" r="2" />
        <circle cx="16" cy="27" r="2" />
      </g>
    </svg>
  );
}

function Seaweed({ left, height, color }: { left: string; height: number; color: string }) {
  return (
    <svg className="sea-weed" style={{ left, height }} viewBox="0 0 60 140" preserveAspectRatio="xMidYMax meet">
      <g fill="none" stroke={color} strokeWidth="8" strokeLinecap="round">
        <path className="sea-blade" d="M18 140c-12-24 10-40 0-66-6-16 2-28 4-40" />
        <path className="sea-blade is-late" d="M32 140c10-30-8-50 2-78 6-18-2-32 0-52" />
        <path className="sea-blade" d="M46 140c-8-20 8-34 2-54" />
      </g>
    </svg>
  );
}

function Coral({ left, height, color }: { left: string; height: number; color: string }) {
  return (
    <svg className="sea-coral" style={{ left, height }} viewBox="0 0 90 80" preserveAspectRatio="xMidYMax meet">
      <path fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" d="M45 80V20M45 58 24 40V22M45 48l20-16V14M24 40 10 32M65 32l14-6" />
    </svg>
  );
}

export function SeaFooter() {
  const footerRef = useRef<HTMLElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [still, setStill] = useState(false);

  // The sea only moves while it can be seen, to save battery on long pages.
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (entry.isIntersecting) {
          setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
          setSeen(true);
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <footer
      ref={footerRef}
      className="site-footer"
      data-paused={!onScreen}
      role="contentinfo"
    >
      <div className="sea-scene" aria-hidden="true">
        <svg className="sea-water" viewBox="0 0 1600 260" preserveAspectRatio="none">
          <defs>
            <linearGradient id="sea-back" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#7ec2ff" stopOpacity=".55" />
              <stop offset="100%" stopColor="#4a8be2" stopOpacity=".55" />
            </linearGradient>
            <linearGradient id="sea-mid" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#5ba6f7" stopOpacity=".7" />
              <stop offset="100%" stopColor="#3074d9" stopOpacity=".7" />
            </linearGradient>
            <linearGradient id="sea-front" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3e90ee" />
              <stop offset="55%" stopColor="#1f62bd" />
              <stop offset="100%" stopColor="#0f3b80" />
            </linearGradient>
          </defs>
          <path className="sea-wave is-back" fill="url(#sea-back)" d="M-320 26 C-120 0 38 42 230 20 C430 0 586 34 778 16 C1002 0 1138 42 1328 24 C1496 8 1608 14 1760 32 L1760 280 L-320 280 Z" />
          <path className="sea-wave is-mid" fill="url(#sea-mid)" d="M-320 42 C-98 16 56 56 250 34 C454 10 604 52 798 30 C1012 8 1146 58 1340 36 C1508 16 1610 28 1760 46 L1760 280 L-320 280 Z" />
          <path className="sea-wave is-front" fill="url(#sea-front)" d="M-320 58 C-98 34 50 70 252 48 C470 22 612 64 810 44 C1018 22 1160 70 1358 50 C1518 34 1624 42 1760 62 L1760 280 L-320 280 Z" />
        </svg>
        <div className="sea-rays" />

        <Swimmer name="whale" top="27%" rest="32vw" size={210} duration={95} delay={-30}><Whale /></Swimmer>
        <Swimmer name="manta" top="50%" rest="68vw" size={120} duration={74} delay={-52} left><Manta /></Swimmer>
        <Swimmer name="dolphin" top="24%" rest="74vw" size={120} duration={44} delay={-8} left><Dolphin /></Swimmer>
        <Swimmer name="dolphin" top="31%" rest="83vw" size={92} duration={44} delay={-5.5} left><Dolphin /></Swimmer>
        <Swimmer name="turtle" top="45%" rest="58vw" size={98} duration={82} delay={-60}><Turtle /></Swimmer>
        <Swimmer name="turtle" top="62%" rest="8vw" size={62} duration={90} delay={-22}><Turtle /></Swimmer>
        <Swimmer name="puffer" top="58%" rest="52vw" size={58} duration={68} delay={-40} left><Puffer /></Swimmer>

        {seen &&
          footerFish.map((fish, index) => (
            <LottieIcon
              key={index}
              path="/lottie/fish.json"
              speed={still ? 0 : fish.playback}
              className={`footer-fish ${fish.wander ? "footer-fish-wander" : ""}`}
              style={
                {
                  "--fish-top": fish.top,
                  "--fish-size": fish.size,
                  "--fish-duration": fish.duration,
                  "--fish-delay": fish.delay,
                  "--fish-from": fish.from,
                  "--fish-mid-a": fish.midA,
                  "--fish-mid-b": fish.midB,
                  "--fish-mid-c": fish.midC,
                  "--fish-to": fish.to,
                  "--fish-face": fish.face,
                  "--fish-drift-y": fish.driftY,
                  "--fish-rise-y": fish.riseY,
                  "--fish-opacity": fish.opacity,
                  "--fish-filter": fish.filter,
                } as CSSProperties
              }
            />
          ))}
        {[1, 2, 3, 4].map((number) => (
          <span key={number} className={`footer-jellyfish footer-jellyfish-${number}`} />
        ))}
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((number) => (
          <span key={number} className={`footer-bubble footer-bubble-${number}`} />
        ))}

        <Seaweed left="3%" height={120} color="#2f9e6e" />
        <Seaweed left="27%" height={84} color="#3bb27d" />
        <Seaweed left="61%" height={104} color="#2b8f7a" />
        <Seaweed left="94%" height={130} color="#2f9e6e" />
        <Coral left="9%" height={62} color="#f0708a" />
        <Coral left="46%" height={48} color="#f39a56" />
        <Coral left="72%" height={64} color="#c987e8" />
        <span className="sea-seahorse sea-bob"><Seahorse /></span>
        <span className="sea-octopus sea-bob"><Octopus /></span>
        <svg className="sea-sand" viewBox="0 0 1600 90" preserveAspectRatio="none">
          <path d="M0 26C180 4 330 10 520 22s330 14 520 0 380-18 560 6v62H0Z" />
        </svg>
        <span className="sea-starfish is-one"><Starfish /></span>
        <span className="sea-starfish is-two"><Starfish /></span>
        <span className="sea-crab"><Crab /></span>
      </div>
      <p className="sea-credit">
        © Copyright 2026 Dr. Mritunjay Shall Peelam. Last updated: December 29, 2026.
      </p>
    </footer>
  );
}
