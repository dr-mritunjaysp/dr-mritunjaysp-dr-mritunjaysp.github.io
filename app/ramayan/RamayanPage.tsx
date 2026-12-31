"use client";

import { Captions, CaptionsOff, Gauge, Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, Search, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import { SeaHeading } from "../Sea";
import { History } from "./History";
import { sitePublicPath } from "../site-public-path";
import { startBeats, type BeatHandle } from "./beat";
import { RamNames } from "./RamNames";
import { startScene, type SceneHandle } from "./scene";
import { kands, partAt, sceneMotion, shotsFor, type SceneName } from "./story";

const media = (file: string) => sitePublicPath(`/media/ramayan/${file}`);

/** One episode: number, file on archive.org, singers, seconds; then kand, first and last doha and first line where they were matched. */
type Episode = { n: number; f: string; s: string; d: number; k?: number; a?: number; b?: number; v?: string; cc?: 1 };
/** One caption: start and end in seconds, the line, and the kand and doha it belongs to. */
type Caption = [number, number, string, number, number];

const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const value = window.localStorage.getItem(`ramayan-${key}`);
      return value === null ? fallback : (JSON.parse(value) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      window.localStorage.setItem(`ramayan-${key}`, JSON.stringify(value));
    } catch {
      // Private windows may refuse storage; the player works without it.
    }
  },
};

const clock = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(total / 3600);
  const rest = `${String(Math.floor(total / 60) % 60).padStart(hours ? 2 : 1, "0")}:${String(total % 60).padStart(2, "0")}`;
  return hours ? `${hours}:${rest}` : rest;
};

const partOf = (episode?: Episode) => (episode?.k && episode.a ? partAt(episode.k, episode.a) : undefined);
const titleOf = (episode: Episode) => episode.v ?? `Episode ${episode.n}`;

/** Three small dots that keep moving while a song waits its turn. */
function Dots() {
  return (
    <span className="rm-dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/** One caption line. Words turn gold as they are heard; long words take a longer share of the time. */
function CaptionLine({ line, time, playing, audio }: { line: Caption; time: number; playing: boolean; audio: RefObject<HTMLAudioElement | null> }) {
  const words = useMemo(() => {
    const list = line[2].split(" ").filter(Boolean);
    const all = list.reduce((sum, word) => sum + word.length + 1, 0);
    return list.map((word, place) => ({ word, from: list.slice(0, place).reduce((sum, item) => sum + item.length + 1, 0) / all }));
  }, [line]);
  const countAt = useCallback(
    (now: number) => words.filter(({ from }) => now + 0.12 >= line[0] + (line[1] - line[0]) * from).length,
    [line, words],
  );
  const [live, setLive] = useState(0);

  // Phones report the position of the sound only now and then, so read it on every frame.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const read = () => {
      if (audio.current) setLive(countAt(audio.current.currentTime));
      frame = requestAnimationFrame(read);
    };
    frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, [audio, countAt, playing]);

  const heard = playing && live ? live : countAt(time);
  return (
    <p className={line[3] ? undefined : "is-spoken"}>
      {words.map(({ word }, place) => (
        <span key={place} className={place < heard ? (place === heard - 1 ? "is-sung is-now" : "is-sung") : undefined}>
          {word}{" "}
        </span>
      ))}
    </p>
  );
}

export function RamayanPage() {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [captions, setCaptions] = useState<{ n: number; lines: Caption[] }>({ n: 0, lines: [] });
  const [showCaptions, setShowCaptions] = useState(true);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [full, setFull] = useState(false);
  const [flat, setFlat] = useState(false);
  const [kand, setKand] = useState(0);
  const [query, setQuery] = useState("");

  const audio = useRef<HTMLAudioElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLCanvasElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SceneHandle | null>(null);
  const resumeAt = useRef(0);
  const aura = useRef<HTMLCanvasElement>(null);
  const rings = useRef<HTMLCanvasElement>(null);
  const songLine = useRef<HTMLCanvasElement>(null);
  const beats = useRef<BeatHandle | null>(null);

  const episode = episodes[index] as Episode | undefined;
  const total = length || episode?.d || 0;

  useEffect(() => {
    let alive = true;
    fetch(sitePublicPath("/data/ramayan/episodes.json"))
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: Episode[]) => {
        if (!alive) return;
        const last = store.get<{ n: number; t: number } | null>("last", null);
        const found = last ? data.findIndex((item) => item.n === last.n) : -1;
        if (last && found >= 0) {
          resumeAt.current = last.t;
          setIndex(found);
          setTime(last.t);
        }
        setVolume(store.get("volume", 1));
        setShowCaptions(store.get("captions", true));
        setEpisodes(data);
      })
      .catch(() => alive && setLoadFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // Captions of the song that is on now.
  const captionFor = episode?.cc ? episode.n : 0;
  useEffect(() => {
    if (!captionFor) return;
    let alive = true;
    fetch(sitePublicPath(`/data/ramayan/cc/${captionFor}.json`))
      .then((response) => (response.ok ? response.json() : []))
      .then((lines: Caption[]) => alive && setCaptions({ n: captionFor, lines }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [captionFor]);

  const lines = useMemo(() => (captionFor && captions.n === captionFor ? captions.lines : []), [captionFor, captions]);
  const at = useMemo(() => {
    let found = -1;
    for (let i = 0; i < lines.length && lines[i][0] <= time + 0.15; i += 1) found = i;
    return found;
  }, [lines, time]);
  const line = at >= 0 && time < lines[at][1] + 2.5 ? lines[at] : undefined;
  const firstSung = useMemo(() => lines.find((item) => item[3]), [lines]);
  const reference = at >= 0 && lines[at][3] ? lines[at] : firstSung;

  // The part of the story being sung: from the captions, or from the position inside the episode.
  const doha =
    reference?.[4] ??
    (episode?.a && episode.b ? Math.round(episode.a + (episode.b - episode.a) * (total ? time / total : 0)) : undefined);
  const nowKand = reference?.[3] ?? episode?.k;
  const part = nowKand && doha ? partAt(nowKand, doha) : undefined;
  // Several pictures in each song, chosen by the words that are being sung
  const [kandNow, firstDoha, lastDoha] = [episode?.k, episode?.a, episode?.b];
  const shots = useMemo(
    () =>
      shotsFor(lines, total, (seconds) => {
        const sung = lines.filter((item) => item[3]);
        const last = sung.filter((item) => item[0] <= seconds).pop() ?? sung[0];
        const verse = last?.[4] ?? (firstDoha && lastDoha ? Math.round(firstDoha + (lastDoha - firstDoha) * (total ? seconds / total : 0)) : 0);
        const book = last?.[3] ?? kandNow;
        return book && verse ? partAt(book, verse) : undefined;
      }),
    [firstDoha, kandNow, lastDoha, lines, total],
  );
  const sceneName: SceneName = shots.filter((shot) => shot.at <= time + 0.3).pop()?.scene ?? "tulsi";
  const sceneRef = useRef(sceneName);

  useEffect(() => {
    sceneRef.current = sceneName;
    scene.current?.show(sceneName);
  }, [sceneName]);

  useEffect(() => {
    if (!episodes.length || !stage.current || !picture.current || !air.current) return;
    const handle = startScene(stage.current, picture.current, air.current, media, sceneRef.current, () => setFlat(true));
    scene.current = handle;
    if (!handle) {
      const frame = requestAnimationFrame(() => setFlat(true));
      return () => cancelAnimationFrame(frame);
    }
    return () => {
      handle.stop();
      scene.current = null;
    };
  }, [episodes.length]);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume, episodes.length]);

  const play = useCallback(() => {
    const player = audio.current;
    if (!player) return;
    setAudioFailed(false);
    if (player.error) player.load();
    player.play().catch((error: DOMException) => {
      if (error.name !== "AbortError") setPlaying(false);
    });
  }, []);

  const go = useCallback(
    (target: number) => {
      const player = audio.current;
      const item = episodes[target];
      if (!item || !player) return;
      resumeAt.current = 0;
      setIndex(target);
      setTime(0);
      setLength(0);
      setBuffered(0);
      // Set here, inside the click, so phones allow the sound to start.
      player.src = `https://archive.org/download/EPI63/${encodeURIComponent(item.f)}`;
      player.playbackRate = speed;
      play();
    },
    [episodes, play, speed],
  );

  const toggle = useCallback(() => {
    const player = audio.current;
    if (!player || !episode) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    if (!player.getAttribute("src")) {
      player.src = `https://archive.org/download/EPI63/${encodeURIComponent(episode.f)}`;
      player.playbackRate = speed;
    }
    play();
  }, [episode, play, speed]);

  const seek = useCallback(
    (seconds: number) => {
      const next = Math.max(0, Math.min(total - 0.5, seconds));
      setTime(next);
      if (audio.current?.readyState) audio.current.currentTime = next;
      else resumeAt.current = next;
    },
    [total],
  );

  // The song's own line as the progress bar, and light that follows the beat of the music.
  useEffect(() => {
    if (!shell.current || !aura.current || !rings.current || !songLine.current || !audio.current) return;
    const handle = startBeats({ shell: shell.current, aura: aura.current, rings: rings.current, line: songLine.current }, audio.current);
    beats.current = handle;
    if (handle) shell.current.dataset.line = "true";
    return () => {
      handle?.stop();
      beats.current = null;
    };
  }, []);

  useEffect(() => beats.current?.playing(playing), [playing]);

  useEffect(() => beats.current?.refresh(), [time, total, buffered, playing]);

  const beatFor = episode?.n ?? 0;
  const beatLoaded = useRef(0);
  useEffect(() => {
    if (!beatFor || beatLoaded.current === beatFor) return;
    let alive = true;
    beats.current?.song(null);
    fetch(sitePublicPath(`/data/ramayan/beats/${beatFor}.bin`))
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
      .then((file) => {
        if (!alive) return;
        beatLoaded.current = beatFor;
        beats.current?.song(new Uint8Array(file));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [beatFor]);

  // Titles and buttons on the phone's lock screen and on keyboards.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !episode) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: titleOf(episode),
      artist: episode.s || "All India Radio",
      album: `Ramcharitmanas${episode.k ? ` · ${kands[episode.k - 1].en}` : ""}`,
      artwork: [{ src: media(`${sceneName}.webp`), sizes: "1280x720", type: "image/webp" }],
    });
    const actions: [MediaSessionAction, () => void][] = [
      ["play", toggle],
      ["pause", toggle],
      ["previoustrack", () => go(index - 1)],
      ["nexttrack", () => go(index + 1)],
    ];
    actions.forEach(([name, handler]) => navigator.mediaSession.setActionHandler(name, handler));
    return () => actions.forEach(([name]) => navigator.mediaSession.setActionHandler(name, null));
  }, [episode, go, index, sceneName, toggle]);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === shell.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else shell.current?.requestFullscreen?.().catch(() => undefined);
  };

  const onKey = (event: KeyboardEvent) => {
    if ((event.target as HTMLElement).closest("input, select, button")) return;
    const actions: Record<string, () => void> = {
      " ": toggle,
      k: toggle,
      ArrowLeft: () => seek(time - 10),
      ArrowRight: () => seek(time + 10),
      c: () => setShowCaptions((value) => !value),
      f: toggleFull,
      m: () => setMuted((value) => !value),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  const changeSpeed = () => {
    const steps = [1, 1.25, 1.5, 0.75];
    const next = steps[(steps.indexOf(speed) + 1) % steps.length];
    setSpeed(next);
    if (audio.current) audio.current.playbackRate = next;
  };

  const upcoming = useMemo(() => {
    const left = Math.max(0, total - time);
    return episodes.slice(index + 1, index + 5).map((item, step, all) => ({
      item,
      position: index + 1 + step,
      wait: all.slice(0, step).reduce((sum, before) => sum + before.d, left) / speed,
    }));
  }, [episodes, index, speed, time, total]);

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return episodes
      .map((item, position) => ({ item, position }))
      .filter(({ item }) => {
        if (kand && item.k !== kand) return false;
        if (!words) return true;
        const about = partOf(item);
        return `${item.n} ${item.s} ${item.v ?? ""} ${about?.hi ?? ""} ${about?.en ?? ""} ${item.k ? `${kands[item.k - 1].en} ${kands[item.k - 1].hi}` : ""}`
          .toLowerCase()
          .includes(words);
      });
  }, [episodes, kand, query]);

  const hasKands = episodes.some((item) => item.k);
  const counted = playing ? "starts in" : "waits";

  return (
    <section className="page-section ramayan-page">
      <RamNames />
      <SeaHeading eyebrow="श्रीरामचरितमानस" title="Ramayan">
        The complete Ramcharitmanas of Tulsidas, sung for All India Radio, with the verses in Hindi as they are sung.
      </SeaHeading>

      <div className="rm-live">
      <canvas ref={aura} className="rm-aura" aria-hidden="true" />
      <div className="rm-player" ref={shell} data-playing={playing} data-full={full} onKeyDown={onKey} tabIndex={-1}>
        <div className="rm-stage" ref={stage} data-flat={flat}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="rm-still" key={flat ? sceneName : "first"} src={media(`${flat ? sceneName : "tulsi"}.webp`)} alt="" />
          {!flat && <canvas ref={picture} className="rm-picture" role="img" aria-label={sceneMotion[sceneName].alt} />}
          {!flat && <canvas ref={air} className="rm-air" aria-hidden="true" />}
          <div className="rm-shade" aria-hidden="true" />

          <div className="rm-now">
            <p className="rm-kand" lang="hi">
              {nowKand ? kands[nowKand - 1].hi : "श्रीरामचरितमानस"}
              {doha ? <span> · दोहा {doha.toLocaleString("hi-IN-u-nu-deva")}</span> : null}
            </p>
            {part && (
              <p className="rm-part">
                <span lang="hi">{part.hi}</span>
                <span>{part.en}</span>
              </p>
            )}
          </div>

          {!playing && episode && (
            <button type="button" className="rm-big" onClick={toggle} aria-label={`Play episode ${episode.n}`}>
              <Play />
            </button>
          )}

          <div className="rm-caption" lang="hi" aria-live="off">
            {showCaptions && line && (
              <CaptionLine key={`${episode?.n}-${at}`} line={line} time={time} playing={playing} audio={audio} />
            )}
            {showCaptions && !line && playing && firstSung && time < firstSung[0] && (
              <p className="rm-intro">कथा परिचय · गायन {clock(firstSung[0] - time)} में</p>
            )}
          </div>
        </div>

        <canvas ref={rings} className="rm-rings" aria-hidden="true" />
        <div className="rm-controls">
          <div className="rm-title">
            <strong lang={episode?.v ? "hi" : undefined}>{episode ? titleOf(episode) : loadFailed ? "The songs could not be loaded" : "Loading the songs"}</strong>
            <span>
              {audioFailed
                ? "archive.org did not send this song. Press play to try again."
                : episode
                  ? `Episode ${episode.n} of ${episodes.length}${episode.s ? ` · ${episode.s}` : ""}`
                  : loadFailed
                    ? "Please reload the page."
                    : ""}
            </span>
          </div>

          <div className="rm-seek">
            <span>{clock(time)}</span>
            <span className="rm-track">
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.round(total))}
              step={1}
              value={Math.min(Math.round(time), Math.round(total))}
              onChange={(event) => seek(Number(event.target.value))}
              aria-label="Position in the song"
              aria-valuetext={`${clock(time)} of ${clock(total)}`}
              style={{ "--done": `${total ? (time / total) * 100 : 0}%`, "--ready": `${total ? (buffered / total) * 100 : 0}%` } as CSSProperties}
              disabled={!episode}
            />
            <canvas ref={songLine} className="rm-line-canvas" aria-hidden="true" />
            </span>
            <span>{clock(total)}</span>
          </div>

          <div className="rm-buttons">
            <div>
              <button type="button" onClick={() => setShowCaptions((value) => (store.set("captions", !value), !value))} aria-pressed={showCaptions} aria-label="Hindi captions" title="Hindi captions">
                {showCaptions ? <Captions /> : <CaptionsOff />}
              </button>
              <button type="button" onClick={changeSpeed} aria-label={`Speed ${speed} times`} title="Speed" className="rm-speed">
                <Gauge />
                <span>{speed}×</span>
              </button>
            </div>
            <div>
              <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous song" title="Previous song"><SkipBack /></button>
              <button type="button" onClick={() => seek(time - 10)} disabled={!episode} aria-label="Back 10 seconds" title="Back 10 seconds"><RotateCcw /></button>
              <button type="button" className="rm-play" onClick={toggle} disabled={!episode} aria-label={playing ? "Pause" : "Play"} data-waiting={waiting}>
                {playing ? <Pause /> : <Play />}
              </button>
              <button type="button" onClick={() => seek(time + 10)} disabled={!episode} aria-label="Forward 10 seconds" title="Forward 10 seconds"><RotateCw /></button>
              <button type="button" onClick={() => go(index + 1)} disabled={index >= episodes.length - 1} aria-label="Next song" title="Next song"><SkipForward /></button>
            </div>
            <div>
              <button type="button" onClick={() => setMuted((value) => !value)} aria-pressed={muted} aria-label={muted ? "Sound on" : "Mute"} title="Sound">
                {muted || volume === 0 ? <VolumeX /> : <Volume2 />}
              </button>
              <input
                className="rm-volume"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setVolume(value);
                  setMuted(false);
                  store.set("volume", value);
                }}
                aria-label="Volume"
                style={{ "--done": `${(muted ? 0 : volume) * 100}%`, "--ready": "0%" } as CSSProperties}
              />
              <button type="button" className="rm-fullscreen" onClick={toggleFull} aria-label={full ? "Leave full screen" : "Full screen"} title="Full screen">
                {full ? <Minimize /> : <Maximize />}
              </button>
            </div>
          </div>
        </div>

        <audio
          ref={audio}
          preload="none"
          muted={muted}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => setWaiting(false)}
          onLoadedMetadata={(event) => {
            const player = event.currentTarget;
            if (Number.isFinite(player.duration)) setLength(player.duration);
            if (resumeAt.current > 0) player.currentTime = resumeAt.current;
            resumeAt.current = 0;
          }}
          onTimeUpdate={(event) => {
            const player = event.currentTarget;
            if (resumeAt.current) return;
            setTime(player.currentTime);
            if (episode && Math.floor(player.currentTime) % 5 === 0) store.set("last", { n: episode.n, t: Math.floor(player.currentTime) });
          }}
          onProgress={(event) => {
            const { buffered: ranges } = event.currentTarget;
            if (ranges.length) setBuffered(ranges.end(ranges.length - 1));
          }}
          onEnded={() => index < episodes.length - 1 && go(index + 1)}
          onError={(event) => {
            if (!event.currentTarget.getAttribute("src")) return;
            setAudioFailed(true);
            setPlaying(false);
            setWaiting(false);
          }}
        />
      </div>
      </div>

      {upcoming.length > 0 && (
        <div className="rm-next">
          <h2>Coming up</h2>
          <ol data-playing={playing}>
            {upcoming.map(({ item, position, wait }) => {
              const about = partOf(item);
              return (
                <li key={item.n}>
                  <button type="button" onClick={() => go(position)} aria-label={`Play episode ${item.n}, ${titleOf(item)}`}>
                    <Dots />
                    <span className="rm-line rm-shine">
                      <span className="rm-song" lang={item.v ? "hi" : undefined}>{titleOf(item)}</span>
                      <span className="rm-about">
                        {item.k && <b lang="hi">{kands[item.k - 1].hi}</b>}
                        {about && <span lang="hi">{about.hi}</span>}
                        <span>{item.s || "All India Radio"}</span>
                        {item.v && <span>Episode {item.n}</span>}
                      </span>
                    </span>
                    <span className="rm-wait">
                      <small>{counted}</small>
                      {clock(wait)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <History episodes={episodes} onPlay={go} media={media} />

      {episodes.length > 0 && (
        <div className="rm-all">
          <div className="rm-all-head">
            <h2>All {episodes.length} episodes</h2>
            <label className="rm-search">
              <Search aria-hidden="true" />
              <input id="ramayan-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a singer, verse or number" aria-label="Search the episodes" />
            </label>
          </div>
          {hasKands && (
            <div className="rm-kands" role="group" aria-label="Kand">
              <button type="button" aria-pressed={kand === 0} onClick={() => setKand(0)}>All</button>
              {kands.map((item, place) => (
                <button type="button" key={item.en} aria-pressed={kand === place + 1} onClick={() => setKand(place + 1)} title={item.en} lang="hi">
                  {item.hi}
                </button>
              ))}
            </div>
          )}
          <ol className="rm-list" tabIndex={0} aria-label="Episodes">
            {shown.map(({ item, position }) => (
              <li key={item.n}>
                <button type="button" onClick={() => (position === index ? toggle() : go(position))} aria-current={position === index ? "true" : undefined}>
                  <span className="rm-number">{position === index && playing ? <Dots /> : item.n}</span>
                  <span className="rm-line">
                    <span className="rm-song" lang={item.v ? "hi" : undefined}>{titleOf(item)}</span>
                    <span className="rm-about">
                      {item.k && <b lang="hi">{kands[item.k - 1].hi}</b>}
                      <span>{item.s || "All India Radio"}</span>
                    </span>
                  </span>
                  <span className="rm-length">{clock(item.d)}</span>
                </button>
              </li>
            ))}
          </ol>
          {!shown.length && <p className="rm-none">No episode matches. Try a singer’s name or another kand.</p>}
        </div>
      )}
    </section>
  );
}
