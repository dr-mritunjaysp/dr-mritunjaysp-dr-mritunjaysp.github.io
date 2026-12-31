"use client";

import { useEffect, useState } from "react";
import { startListening, stopListening, type Listening } from "./sound-level";

const WORDS: Record<Listening, string> = {
  off: "Tap and talk",
  asking: "Allow the mic",
  on: "Listening",
  refused: "Mic is off",
};

/** Lets the circle of light around the photo move with the sound in the room. */
export function ListenButton() {
  const [state, setState] = useState<Listening>("off");
  useEffect(() => stopListening, []);
  const open = state === "on" || state === "asking";

  return (
    <div className="listen" data-state={state}>
      <button
        type="button"
        aria-pressed={open}
        aria-describedby="listen-note"
        onClick={() => {
          if (!open) return void startListening(setState);
          stopListening();
          setState("off");
        }}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="2" width="6" height="12" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
        </svg>
        <span aria-live="polite">{WORDS[state]}</span>
      </button>
      <p id="listen-note">
        {state === "refused"
          ? "Allow the microphone for this site in your browser, then tap again."
          : "The circle moves with the sound around you. Nothing is recorded or sent."}
      </p>
    </div>
  );
}
