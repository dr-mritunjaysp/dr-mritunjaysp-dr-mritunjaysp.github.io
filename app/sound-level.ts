/**
 * How loud it is around the visitor, for the circle of light on Home.
 * The microphone opens only after a tap. The sound is measured here, in the
 * page, and is never recorded, played back or sent anywhere.
 */
const BANDS = 40;

/** Read by the globe on every frame. All of it is 0 while nobody listens. */
export const sound = { on: false, level: 0, bands: new Float32Array(BANDS) };

export type Listening = "off" | "asking" | "on" | "refused";

let release = () => {};
/** Goes up on every start and stop, so that a late answer to an old question is dropped. */
let turn = 0;

export function stopListening() {
  turn++;
  release();
  release = () => {};
  sound.on = false;
}

export async function startListening(changed: (state: Listening) => void) {
  stopListening();
  const own = turn;
  changed("asking");
  let stream: MediaStream | undefined;
  let audio: AudioContext | undefined;
  try {
    // Made during the tap: Safari keeps an audio context silent otherwise.
    audio = new AudioContext();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
    });
    await audio.resume();
  } catch {
    void audio?.close();
    stream?.getTracks().forEach((track) => track.stop());
    if (own === turn) changed("refused");
    return;
  }
  if (own !== turn) {
    stream.getTracks().forEach((track) => track.stop());
    void audio.close();
    return;
  }

  const ear = audio.createAnalyser();
  ear.fftSize = 1024;
  ear.smoothingTimeConstant = 0.6;
  audio.createMediaStreamSource(stream).connect(ear);
  const wave = new Float32Array(ear.fftSize);
  const tones = new Uint8Array(ear.frequencyBinCount);
  const step = audio.sampleRate / ear.fftSize;
  let quiet = -50;
  let last = performance.now();
  let request = 0;

  const measure = (now: number) => {
    const passed = Math.min(0.1, (now - last) / 1000);
    last = now;
    ear.getFloatTimeDomainData(wave);
    const loud = 20 * Math.log10(Math.sqrt(wave.reduce((sum, value) => sum + value * value, 0) / wave.length) + 1e-6);
    // Learns how loud the room is when nobody talks, so that a fan alone does not move the circle.
    quiet = Math.max(-75, Math.min(-38, loud < quiet ? quiet + (loud - quiet) * passed * 3 : quiet + passed * 0.4));
    const aim = Math.max(0, Math.min(1, (loud - quiet - 7) / 26));
    // Rises at once and falls slowly.
    sound.level += (aim - sound.level) * (1 - Math.exp(-passed * (aim > sound.level ? 22 : 4.5)));
    ear.getByteFrequencyData(tones);
    for (let band = 0; band < BANDS; band++) {
      const bin = Math.min(tones.length - 1, Math.round((90 * 60 ** (band / (BANDS - 1))) / step));
      sound.bands[band] = (tones[bin] / 255) * sound.level;
    }
    request = requestAnimationFrame(measure);
  };
  request = requestAnimationFrame(measure);
  sound.on = true;

  const end = () => {
    if (own !== turn) return;
    stopListening();
    changed("off");
  };
  // The microphone closes when the visitor goes to another tab or takes the permission back.
  const hidden = () => document.hidden && end();
  document.addEventListener("visibilitychange", hidden);
  stream.getTracks().forEach((track) => track.addEventListener("ended", end));
  release = () => {
    cancelAnimationFrame(request);
    document.removeEventListener("visibilitychange", hidden);
    stream.getTracks().forEach((track) => track.stop());
    void audio.close();
    sound.level = 0;
    sound.bands.fill(0);
  };
  changed("on");
}
