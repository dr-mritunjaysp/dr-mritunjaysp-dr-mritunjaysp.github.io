import { useId } from "react";

/** The green stem that carries a lotus above the water. */
export function LotusStem() {
  const green = useId();
  return (
    <svg className="lotus-stem" viewBox="0 0 40 200" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={green}>
          <stop offset="0" stopColor="#3f7f2c" />
          <stop offset=".35" stopColor="#c4e88a" />
          <stop offset=".6" stopColor="#7fbb4c" />
          <stop offset="1" stopColor="#2c6424" />
        </linearGradient>
      </defs>
      <path d="M8 0C10 60 15 90 12 200H29C31 100 29 60 33 0Z" fill={`url(#${green})`} />
      <path d="m11 62-6-4 7 10ZM30 44l6-5-6 11ZM13 104l-7-4 7 10ZM30 88l6-5-6 11Z" fill="#3c7a2b" />
    </svg>
  );
}
