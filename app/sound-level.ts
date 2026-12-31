/**
 * How loud it is around the visitor, for the circle of light on Home.
 * The browser asks for the microphone when Home opens. The sound is measured
 * here, in the page, and is never recorded, played back or sent anywhere.
 */
const BANDS = 40;
/** Fades both ends of the 1024 samples, so that tones stay apart. */
const SOFT = Float32Array.from({ length: 1024 }, (_, index) => 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / 1024));

/** Read by the globe on every frame. All of it is 0 while nobody listens. */
export const sound = { level: 0, bands: new Float32Array(BANDS) };

let release = () => {};
/** Goes up on every start and stop, so that a late answer to an old question is dropped. */
let turn = 0;
/** After a no, the question does not come back until the page is loaded again. */
let refused = false;

type Ear = { wave: Float32Array<ArrayBuffer>; rate: number; read: () => void; wake: () => void; close: () => void };

/** Chrome and Edge give the samples of a track directly; the type is not in TypeScript yet. */
type Samples = { numberOfFrames: number; sampleRate: number; close: () => void; copyTo: (to: Float32Array, how: object) => void };
type Processor = new (from: { track: MediaStreamTrack }) => { readable: ReadableStream<Samples> };

/** Keeps the last samples of the microphone in `wave`. */
function listenTo(track: MediaStreamTrack, stream: MediaStream): Ear {
  const wave = new Float32Array(1024);
  const Direct = (window as unknown as { MediaStreamTrackProcessor?: Processor }).MediaStreamTrackProcessor;
  if (Direct) {
    // An audio context may sleep there until the first touch. The samples themselves flow at once.
    const reader = new Direct({ track }).readable.getReader();
    const ear: Ear = { wave, rate: 48000, read: () => {}, wake: () => {}, close: () => void reader.cancel().catch(() => {}) };
    void (async () => {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return;
        const part = new Float32Array(value.numberOfFrames);
        value.copyTo(part, { planeIndex: 0, format: "f32-planar" });
        ear.rate = value.sampleRate;
        value.close();
        const fresh = part.subarray(-wave.length);
        wave.copyWithin(0, fresh.length);
        wave.set(fresh, wave.length - fresh.length);
      }
    })().catch(() => {});
    return ear;
  }
  // Safari and Firefox. If the sound is still asleep, the first touch or key press wakes it.
  const audio = new AudioContext();
  const wake = () => void (audio.state === "suspended" && audio.resume());
  const touches = ["pointerdown", "pointerup", "touchend", "keydown"] as const;
  touches.forEach((touch) => window.addEventListener(touch, wake, { passive: true }));
  wake();
  const analyser = audio.createAnalyser();
  analyser.fftSize = wave.length;
  audio.createMediaStreamSource(stream).connect(analyser);
  return {
    wave,
    rate: audio.sampleRate,
    read: () => analyser.getFloatTimeDomainData(wave),
    wake,
    close: () => {
      touches.forEach((touch) => window.removeEventListener(touch, wake));
      void audio.close();
    },
  };
}

/** How strong one tone is in the wave, from 0 to 1 (Goertzel's method); `pitch` is in turns per sample. */
function strength(wave: Float32Array, pitch: number) {
  const twice = 2 * Math.cos(2 * Math.PI * pitch);
  let one = 0;
  let two = 0;
  for (let index = 0; index < wave.length; index++) {
    const next = wave[index] * SOFT[index] + twice * one - two;
    two = one;
    one = next;
  }
  const power = Math.sqrt(Math.max(0, one * one + two * two - twice * one * two)) / wave.length;
  return Math.max(0, Math.min(1, (20 * Math.log10(power + 1e-6) + 100) / 70));
}

export function stopListening() {
  turn++;
  release();
  release = () => {};
}

export async function startListening() {
  stopListening();
  // People who ask for less motion see a still circle, so there is nothing to listen for.
  if (refused || !navigator.mediaDevices || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const own = turn;
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
    });
  } catch {
    refused = true;
    return;
  }
  if (own !== turn) {
    stream.getTracks().forEach((track) => track.stop());
    return;
  }

  const ear = listenTo(stream.getAudioTracks()[0], stream);
  const { wave } = ear;
  let quiet = -50;
  let last = performance.now();
  let request = 0;

  const measure = (now: number) => {
    const passed = Math.min(0.1, (now - last) / 1000);
    last = now;
    ear.read();
    const loud = 20 * Math.log10(Math.sqrt(wave.reduce((sum, value) => sum + value * value, 0) / wave.length) + 1e-6);
    if (loud < -100) return void (request = requestAnimationFrame(measure)); // Not awake yet.
    // Learns how loud the room is when nobody talks, so that a fan alone does not move the circle.
    quiet = Math.max(-75, Math.min(-38, loud < quiet ? quiet + (loud - quiet) * passed * 3 : quiet + passed * 0.4));
    const aim = Math.max(0, Math.min(1, (loud - quiet - 7) / 26));
    // Rises at once and falls slowly.
    sound.level += (aim - sound.level) * (1 - Math.exp(-passed * (aim > sound.level ? 22 : 4.5)));
    for (let band = 0; band < BANDS; band++) {
      const tone = strength(wave, (90 * 60 ** (band / (BANDS - 1))) / ear.rate);
      sound.bands[band] += (tone * sound.level - sound.bands[band]) * 0.4;
    }
    request = requestAnimationFrame(measure);
  };
  request = requestAnimationFrame(measure);

  // Deaf while the visitor is in another tab.
  const hidden = () => {
    stream.getTracks().forEach((track) => (track.enabled = !document.hidden));
    ear.wake();
  };
  document.addEventListener("visibilitychange", hidden);
  // The visitor took the permission back.
  stream.getTracks().forEach((track) => track.addEventListener("ended", () => own === turn && stopListening()));
  release = () => {
    cancelAnimationFrame(request);
    document.removeEventListener("visibilitychange", hidden);
    ear.close();
    stream.getTracks().forEach((track) => track.stop());
    sound.level = 0;
    sound.bands.fill(0);
  };
}
