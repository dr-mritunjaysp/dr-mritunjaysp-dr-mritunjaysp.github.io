"use client";

import { ChevronLeft, ChevronRight, Pause, Play, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { sha256, shaSteps } from "../crypto";
import { addDots, CURVE, curveDots, inverseOf, poolLoss, PROGRAMS, runStack, seeded, slopeOf, smallCheck, smallSign, stealKey, through, timesDot, wrap } from "../models";
import { Choice, Demo, number, percent, Slider, Stats, Status, useBeat } from "../ui";

const word = (value: number) => value.toString(16).padStart(8, "0");

/* ---------- SHA-256, round by round ---------- */

const NAMES = ["a", "b", "c", "d", "e", "f", "g", "h"];

export function ShaDemo() {
  const [text, setText] = useState("Asha pays Bala 5");
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(false);
  const { length, words, start, rounds, digest } = useMemo(() => shaSteps(text), [text]);
  useBeat(running, 420, () => {
    if (at >= 64) setRunning(false);
    else setAt(at + 1);
  });
  const round = at > 0 ? rounds[at - 1] : null;
  const now = round?.after ?? start;
  const used = at - 1;
  const kind = (index: number) => {
    const from = index * 4;
    return from >= 56 ? "is-length" : from + 3 < length ? "is-text" : from <= length ? "is-edge" : "";
  };
  return (
    <Demo title="Watch SHA-256 work" hint="Type a short text. It becomes 16 words of 32 bits, these become 64, and each round stirs one word into the eight registers. Go through the rounds one by one, or press Run." onReset={() => { setText("Asha pays Bala 5"); setAt(0); setRunning(false); }}>
      <label className="bc-field">
        <span className="bc-label">Text, up to 55 bytes (now {length})</span>
        <input value={text} maxLength={55} onChange={(event) => { setText(event.target.value); setAt(0); setRunning(false); }} />
      </label>
      <div>
        <span className="bc-label">The 64 words W. The first 16 hold the <i className="is-text">text</i>, the padding and the <i className="is-length">length</i>.</span>
        <ol className="bc-words" aria-label="Words of the message schedule">
          {words.map((value, index) => (
            <li key={index} className={`${index < 16 ? kind(index) : ""}${index === used ? " is-now" : used >= 16 && [2, 7, 15, 16].includes(used - index) ? " is-source" : ""}`} title={`W${index}`}>{word(value)}</li>
          ))}
        </ol>
      </div>
      <Slider label="Round" min={0} max={64} value={at} show={`${at} of 64`} onChange={(value) => { setAt(value); setRunning(false); }} />
      <ol className="bc-registers" aria-label="The eight registers">
        {now.map((value, index) => <li key={index} className={round && (index === 0 || index === 4) ? "is-new" : undefined}><b>{NAMES[index]}</b><code>{word(value)}</code></li>)}
      </ol>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={() => { if (at >= 64) setAt(0); setRunning(!running); }}>{running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {running ? "Pause" : "Run"}</button>
        <button type="button" disabled={at === 0} onClick={() => { setRunning(false); setAt(at - 1); }}><ChevronLeft size={16} aria-hidden="true" /> Back</button>
        <button type="button" disabled={at >= 64} onClick={() => { setRunning(false); setAt(at + 1); }}>Next round <ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      {round ? (
        <ol className="bc-math">
          <li><span>Σ1(e) and Ch(e,f,g)</span><code>{word(round.S1)} {word(round.ch)}</code></li>
          <li><span>K and W, round {at - 1}</span><code>{word(round.k)} {word(round.w)}</code></li>
          <li><span>T1</span><code>h + Σ1 + Ch + K + W = {word(round.t1)}</code></li>
          <li><span>Σ0(a) and Maj(a,b,c)</span><code>{word(round.S0)} {word(round.maj)}</code></li>
          <li><span>T2</span><code>Σ0 + Maj = {word(round.t2)}</code></li>
          <li><span>New e, new a</span><code>d + T1 = {word(round.after[4])}, T1 + T2 = {word(round.after[0])}</code></li>
        </ol>
      ) : <p className="bc-note">Round 0 shows the starting values, taken from the square roots of 2, 3, 5, 7, 11, 13, 17 and 19.</p>}
      {at === 64 && (
        <div className="bc-hash" aria-live="polite">
          <span className="bc-label">Add the starting values, and the eight registers are the hash</span>
          <div><code>{digest.map(word).join("")}</code></div>
          <Status ok={digest.map(word).join("") === sha256(text)} yes="Same as the SHA-256 of the first demo" no="Different" />
        </div>
      )}
    </Demo>
  );
}

/* ---------- Birthday search ---------- */

type Hit = { bits: number; tries: number; one: string; two: string; hash: string };

function collide(bits: number, salt: number): Hit {
  const seen = new Map<string, string>();
  for (let tries = 1; ; tries += 1) {
    const text = `file ${salt}-${tries}`;
    const hash = sha256(text).slice(0, bits / 4);
    const other = seen.get(hash);
    if (other) return { bits, tries, one: other, two: text, hash };
    seen.set(hash, text);
  }
}

export function BirthdayDemo() {
  const [bits, setBits] = useState(16);
  const [hits, setHits] = useState<Hit[]>([]);
  const [salt, setSalt] = useState(1);
  const find = (count: number) => {
    setHits([...Array.from({ length: count }, (_, index) => collide(bits, salt + index)), ...hits]);
    setSalt(salt + count);
  };
  const last = hits[0];
  const expected = Math.sqrt((Math.PI / 2) * 2 ** bits);
  const most = expected * 3;
  return (
    <Demo title="Find a real collision" hint="Here only the first few digits of SHA-256 count. Your device hashes one file name after another and remembers all of them, until two are equal." onReset={() => { setHits([]); setBits(16); }}>
      <Choice label="Length of the short hash" value={bits} options={[[12, "12 bits"], [16, "16 bits"], [20, "20 bits"]]} onChange={(value) => { setBits(value); setHits([]); }} />
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={() => find(1)}><Search size={16} aria-hidden="true" /> Find a collision</button>
        <button type="button" onClick={() => find(20)}>Find 20 more</button>
      </div>
      {last && (
        <ol className="bc-math" aria-live="polite">
          <li><span>First file</span><code>{last.one}: <mark>{last.hash}</mark>{sha256(last.one).slice(last.hash.length, 20)}…</code></li>
          <li><span>Second file</span><code>{last.two}: <mark>{last.hash}</mark>{sha256(last.two).slice(last.hash.length, 20)}…</code></li>
        </ol>
      )}
      <svg className="bc-svg bc-plot" viewBox="0 0 400 74" role="img" aria-label={`Tries of ${hits.length} searches. The average should be near ${number(expected)}.`}>
        <line className="bc-axis" x1={10} x2={390} y1={44} y2={44} />
        <line className="bc-target" x1={10 + 380 / 3} x2={10 + 380 / 3} y1={8} y2={50} />
        <text x={10 + 380 / 3} y={66} textAnchor="middle" className="is-small">theory: {number(expected)} tries</text>
        <text x={390} y={66} textAnchor="end" className="is-small">{number(most)}</text>
        {hits.slice(0, 120).map((hit, index) => <circle key={hits.length - index} className={index ? "bc-speck" : "bc-speck is-now"} cx={10 + Math.min(1, hit.tries / most) * 380} cy={index ? 40 - ((hits.length - index) % 6) * 5 : 30} r={index ? 3.5 : 5.5} />)}
      </svg>
      <Stats items={[["Possible hashes", number(2 ** bits)], ["Last search", last ? `${number(last.tries)} tries` : "Not run yet"], [`Average of ${hits.length} searches`, hits.length ? `${number(hits.reduce((sum, hit) => sum + hit.tries, 0) / hits.length)} tries` : "Not run yet"]]} />
    </Demo>
  );
}

/* ---------- Points on a small curve ---------- */

const DOTS = curveDots();
const px = (x: number) => 22 + x * 5.4;
const py = (y: number) => 372 - y * 5.4;
const show = (dot: [number, number] | null) => (dot ? `(${dot[0]}, ${dot[1]})` : "the point at infinity");

export function CurveDemo() {
  const [mode, setMode] = useState<"walk" | "add">("walk");
  const [steps, setSteps] = useState(1);
  const [a, setA] = useState(5);
  const [b, setB] = useState(16);
  const { p, n, G } = CURVE;
  const A = timesDot(a, G) as [number, number];
  const B = timesDot(b, G) as [number, number];
  const sum = addDots(A, B);
  const slope = slopeOf(A, B);
  const here = timesDot(steps, G) as [number, number];
  const trail = Array.from({ length: Math.min(steps, 12) }, (_, index) => timesDot(steps - index, G) as [number, number]);
  const bits = steps.toString(2);
  return (
    <Demo title="Walk on a curve you can see" hint={`All points of y² = x³ + 7 modulo ${p}. There are ${n - 1} of them, plus one at infinity. Step from G again and again: the points jump about, and nobody can tell from a point how many steps it took.`} onReset={() => { setMode("walk"); setSteps(1); setA(5); setB(16); }}>
      <Choice label="Show" value={mode} options={[["walk", "Steps of G"], ["add", "Adding two points"]]} onChange={setMode} />
      {mode === "walk" ? (
        <Slider label="Private key d, the number of steps" min={1} max={n - 1} value={steps} onChange={setSteps} />
      ) : (
        <div className="bc-two">
          <Slider dot="var(--s1)" label="P is this many steps from G" min={1} max={n - 1} value={a} onChange={setA} />
          <Slider dot="var(--s3)" label="Q is this many steps from G" min={1} max={n - 1} value={b} onChange={setB} />
        </div>
      )}
      <svg className="bc-svg bc-field-plot" viewBox="0 0 400 392" role="img" aria-label={mode === "walk" ? `${steps} steps from G lead to ${show(here)}` : `P plus Q is ${show(sum)}`}>
        <rect className="bc-frame" x={14} y={8} width={372} height={372} rx={6} />
        {DOTS.map(([x, y]) => <circle key={`${x}-${y}`} className="bc-speck" cx={px(x)} cy={py(y)} r={2.7} />)}
        {mode === "walk" && trail.length > 1 && <polyline className="bc-trail" points={trail.map(([x, y]) => `${px(x)},${py(y)}`).join(" ")} />}
        {mode === "walk" && <><circle cx={px(G[0])} cy={py(G[1])} r={5} fill="var(--s3)" /><circle cx={px(here[0])} cy={py(here[1])} r={7} fill="var(--s2)" /></>}
        {mode === "add" && (
          <>
            {slope !== null && Array.from({ length: p }, (_, x) => <circle key={x} className="bc-line-dot" cx={px(x)} cy={py(wrap(A[1] + slope * (x - A[0]), p))} r={1.6} />)}
            {sum && <line className="bc-trail" x1={px(sum[0])} x2={px(sum[0])} y1={py(wrap(-sum[1], p))} y2={py(sum[1])} />}
            {sum && <circle cx={px(sum[0])} cy={py(wrap(-sum[1], p))} r={5} fill="none" stroke="var(--s2)" strokeWidth={2} />}
            <circle cx={px(A[0])} cy={py(A[1])} r={6} fill="var(--s1)" />
            <circle cx={px(B[0])} cy={py(B[1])} r={6} fill="var(--s3)" />
            {sum && <circle cx={px(sum[0])} cy={py(sum[1])} r={7} fill="var(--s2)" />}
          </>
        )}
      </svg>
      {mode === "walk" ? (
        <ol className="bc-math">
          <li><span>Start (green)</span><code>G = {show(G)}</code></li>
          <li><span>Public key (orange)</span><code>Q = {steps}G = {show(here)}</code></li>
          <li><span>Short cut</span><code>{steps} = {bits} in binary: {bits.length - 1} doublings and {bits.replaceAll("0", "").length - 1} additions</code></li>
          <li><span>Check</span><code>{here[1]}² mod {p} = {(here[1] * here[1]) % p}, {here[0]}³ + 7 mod {p} = {(here[0] ** 3 + 7) % p}</code></li>
        </ol>
      ) : (
        <ol className="bc-math" aria-live="polite">
          <li><span>P and Q</span><code>{show(A)} and {show(B)}</code></li>
          {slope === null || !sum ? <li><span>Slope</span><code>The line is vertical, so P + Q is the point at infinity, which plays the part of zero.</code></li> : (
            <>
              <li><span>Slope λ</span><code>{a === b ? `3·${A[0]}² / (2·${A[1]})` : `(${B[1]} − ${A[1]}) / (${B[0]} − ${A[0]})`} = {slope} (mod {p})</code></li>
              <li><span>x₃ = λ² − x₁ − x₂</span><code>{slope}² − {A[0]} − {B[0]} = {sum[0]} (mod {p})</code></li>
              <li><span>y₃ = λ(x₁ − x₃) − y₁</span><code>{slope}·({A[0]} − {sum[0]}) − {A[1]} = {sum[1]} (mod {p})</code></li>
              <li><span>P + Q (orange)</span><code>{show(sum)}, which is {a} + {b} = {(a + b) % n} steps from G{a + b > n ? `, since the walk starts again after ${n}` : ""}</code></li>
            </>
          )}
        </ol>
      )}
      {mode === "add" && <p className="bc-note">The small dots are the straight line through P and Q. It leaves the picture on one side and comes back on the other. The empty ring is the third meeting point, and its mirror image is the sum.</p>}
    </Demo>
  );
}

/* ---------- Signing with small numbers ---------- */

export function SmallSignDemo() {
  const [d, setD] = useState(13);
  const [k, setK] = useState(29);
  const [z, setZ] = useState(41);
  const [change, setChange] = useState(false);
  const [again, setAgain] = useState(false);
  const { n, G } = CURVE;
  const Q = timesDot(d, G);
  const { R, r, s } = smallSign(z, d, k);
  const seen = change ? (z + 1) % n : z;
  const check = smallCheck(seen, r, s, Q);
  const z2 = (z + 19) % n;
  const two = smallSign(z2, d, k);
  const stolen = stealKey(z, s, z2, two.s, r);
  const usable = r !== 0 && s !== 0;
  return (
    <Demo title="Sign with numbers you can check by hand" hint={`The same steps as in Bitcoin, on the small curve above with n = ${n}. Change the numbers and follow each line. Then make the mistake of using k twice.`} onReset={() => { setD(13); setK(29); setZ(41); setChange(false); setAgain(false); }}>
      <div className="bc-three">
        <Slider label="Private key d" min={1} max={n - 1} value={d} onChange={setD} />
        <Slider label="Random number k" min={1} max={n - 1} value={k} onChange={setK} />
        <Slider label="Hash of the message z" min={0} max={n - 1} value={z} onChange={setZ} />
      </div>
      <ol className="bc-math">
        <li><span>Public key</span><code>Q = {d}G = {show(Q)}</code></li>
        <li><span>Random point</span><code>R = {k}G = {show(R)}, so r = {r}</code></li>
        <li><span>Signature</span><code>k⁻¹ = {inverseOf(k, n)}, s = {inverseOf(k, n)}·({z} + {r}·{d}) mod {n} = {s}</code></li>
        {usable && (
          <>
            <li><span>Bala computes</span><code>s⁻¹ = {check.w}, u₁ = {seen}·{check.w} = {check.u1}, u₂ = {r}·{check.w} = {check.u2}</code></li>
            <li><span>Bala checks</span><code>{check.u1}G + {check.u2}Q = {show(check.point)}, x must be {r}</code></li>
          </>
        )}
      </ol>
      <div className="bc-verdict" aria-live="polite">
        {usable ? <Status ok={check.ok} yes="The signature is valid" no="Rejected: this is not the message that was signed" /> : <Status ok={false} yes="" no="r or s is 0: a wallet would take another k" />}
        <button type="button" aria-pressed={change} onClick={() => setChange(!change)}>Change the message by 1</button>
        <button type="button" aria-pressed={again} onClick={() => setAgain(!again)}>Sign a second message with the same k</button>
      </div>
      {again && usable && (
        <ol className="bc-math" aria-live="polite">
          <li><span>Everyone sees</span><code>(r, s₁) = ({r}, {s}) for z₁ = {z}, and (r, s₂) = ({two.r}, {two.s}) for z₂ = {z2}</code></li>
          <li><span>Thief finds k</span><code>(z₁ − z₂)/(s₁ − s₂) = {wrap(z - z2, n)}/{wrap(s - two.s, n)} = {stolen.k}</code></li>
          <li><span>Thief finds d</span><code className="is-wrong">(s₁·k − z₁)/r = {stolen.d}, the private key</code></li>
        </ol>
      )}
    </Demo>
  );
}

/* ---------- Waiting for a block ---------- */

export function WaitingDemo() {
  const [waits, setWaits] = useState<number[]>([]);
  const [past, setPast] = useState(0);
  const run = (count: number) => setWaits([...waits, ...Array.from({ length: count }, () => -10 * Math.log(1 - Math.random()))].slice(-20000));
  const bins = Array.from({ length: 20 }, (_, index) => waits.filter((wait) => wait >= index * 2.5 && wait < index * 2.5 + 2.5).length / Math.max(1, waits.length));
  const left = waits.filter((wait) => wait > past).map((wait) => wait - past);
  const y = (share: number) => 150 - (share / 0.27) * 130;
  const x = (minutes: number) => 34 + (minutes / 50) * 358;
  const curve = Array.from({ length: 51 }, (_, minute) => `${x(minute)},${y((2.5 / 10) * Math.exp(-minute / 10))}`).join(" ");
  const average = left.length ? left.reduce((sum, wait) => sum + wait, 0) / left.length : 0;
  return (
    <Demo title="How long until the next block?" hint="Blocks come every 10 minutes on average, but at random. Time a few thousand of them. Then say how long you have waited already, and see how much longer it takes." onReset={() => { setWaits([]); setPast(0); }}>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={() => run(2000)}><Play size={16} aria-hidden="true" /> Time 2,000 blocks</button>
        <span className="bc-live">{number(waits.length)} blocks timed</span>
      </div>
      <Slider label="You have waited already" min={0} max={30} value={past} show={`${past} min`} onChange={setPast} />
      <svg className="bc-svg bc-plot" viewBox="0 0 400 186" role="img" aria-label="How often each waiting time occurs, with the curve from the theory">
        {bins.map((share, index) => (
          <g key={index} data-tip={`${percent(share)} of the blocks|${number(index * 2.5, 1)} to ${number(index * 2.5 + 2.5, 1)} minutes`}>
            <rect className="bc-hit" x={x(index * 2.5)} y={14} width={17} height={136} />
            <rect className="bc-bar" x={x(index * 2.5) + 1} width={15.9} y={y(share)} height={Math.max(0, 150 - y(share))} rx={2} opacity={index * 2.5 + 2.5 > past ? 1 : 0.28} />
          </g>
        ))}
        <polyline className="bc-theory" points={curve} />
        <line className="bc-axis" x1={34} x2={392} y1={150} y2={150} />
        {[0, 10, 20, 30, 40, 50].map((tick) => <text key={tick} x={x(tick)} y={166} textAnchor="middle" className="is-small">{tick}</text>)}
        <text x={213} y={182} textAnchor="middle" className="is-small">Minutes until the next block</text>
        {[0, 0.1, 0.2].map((tick) => <text key={tick} x={29} y={y(tick) + 4} textAnchor="end" className="is-small">{tick * 100}%</text>)}
        <text x={x(9)} y={y(0.13)} className="is-small">curve: theory</text>
      </svg>
      <Stats
        items={[
          ["Average wait", waits.length ? `${number(waits.reduce((sum, wait) => sum + wait, 0) / waits.length, 1)} min` : "Not run yet"],
          ["Longer than 20 minutes", waits.length ? `${percent(waits.filter((wait) => wait > 20).length / waits.length)}, theory 13.5%` : "Theory: 13.5%"],
          [`Still to wait after ${past} min`, left.length ? `${number(average, 1)} min on average` : "Not run yet"],
        ]}
      />
      <p className="bc-note">The last number stays near 10 however far you move the slider. The search has no memory, so a block is never &ldquo;due&rdquo;.</p>
    </Demo>
  );
}

/* ---------- A tiny virtual machine ---------- */

export function StackDemo() {
  const [which, setWhich] = useState<"sum" | "loop">("sum");
  const [limit, setLimit] = useState(30000);
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(false);
  const program = PROGRAMS[which];
  const gas = which === "loop" ? 120 : limit;
  const { frames, end } = useMemo(() => runStack(program, gas), [program, gas]);
  const step = Math.min(at, frames.length - 1);
  const over = step === frames.length - 1;
  useBeat(running, which === "loop" ? 420 : 1100, () => {
    if (over) setRunning(false);
    else setAt(step + 1);
  });
  const now = frames[step];
  const restart = () => { setAt(0); setRunning(false); };
  return (
    <Demo title="Run a program on a tiny virtual machine" hint="The first program computes (3 + 4) × 5 and stores the result. The second never ends by itself. Follow the stack and the gas." onReset={() => { setWhich("sum"); setLimit(30000); restart(); }}>
      <Choice label="Program" value={which} options={[["sum", "Compute and store"], ["loop", "Endless loop"]]} onChange={(value) => { setWhich(value); restart(); }} />
      {which === "sum" && <Choice label="Gas limit" value={limit} options={[[30000, "30,000"], [15000, "15,000, too little"]]} onChange={(value) => { setLimit(value); restart(); }} />}
      <div className="bc-machine">
        <ol aria-label="Program">
          {program.map((op, index) => <li key={op.at} className={index === now.op ? "is-now" : undefined}><small>{op.at}</small><code>{op.name}{op.value === undefined ? "" : ` ${op.value}`}</code><small>{number(op.gas)} gas</small></li>)}
        </ol>
        <div>
          <span className="bc-label">Stack, top first</span>
          <ul className="bc-pile">{now.stack.length === 0 ? <li className="is-none">empty</li> : [...now.stack].reverse().map((value, index) => <li key={now.stack.length - index}>{value}</li>)}</ul>
          <span className="bc-label">Storage slot 0</span>
          <b>{now.stored ?? "empty"}</b>
        </div>
      </div>
      <div className="bc-gas" role="img" aria-label={`${number(now.gas)} of ${number(gas)} gas left`}><i style={{ width: `${(now.gas / gas) * 100}%` }} /></div>
      <p className="bc-note" aria-live="polite">{now.note}</p>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={() => { if (over) setAt(0); setRunning(!running); }}>{running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {running ? "Pause" : "Run"}</button>
        <button type="button" disabled={over} onClick={() => { setRunning(false); setAt(step + 1); }}>One instruction</button>
        {over && <Status ok={end === "done"} yes="Finished, the state is kept" no="Out of gas, everything undone" />}
      </div>
      <Stats items={[["Gas used", number(gas - now.gas)], ["Gas left", number(now.gas)], ["Instructions run", number(step)]]} />
      <p className="bc-note">Prices are those of Ethereum at the end of 2026. The upgrade called Glamsterdam, planned for 26 January 2027, makes a new storage slot several times dearer.</p>
    </Demo>
  );
}

/* ---------- Pool owner against holder ---------- */

export function LossDemo() {
  const [price, setPrice] = useState(4000);
  const r = price / 2000;
  const x = (value: number) => 44 + (value / 10000) * 346;
  const y = (loss: number) => 22 - loss * 260;
  const line = Array.from({ length: 100 }, (_, index) => 100 + index * 100).map((value) => `${x(value)},${y(poolLoss(value / 2000))}`).join(" ");
  const eth = 1 / Math.sqrt(r);
  const dollars = 2000 * Math.sqrt(r);
  return (
    <Demo title="Own a part of the pool" hint="You put in 1 ETH and 2,000 dollars when ETH cost 2,000 dollars. Now move the price and compare your share of the pool with simply keeping both.">
      <Slider label="Price of ETH now" min={200} max={10000} step={100} value={price} show={`$${number(price)}`} onChange={setPrice} />
      <svg className="bc-svg bc-plot" viewBox="0 0 400 196" role="img" aria-label={`Loss against holding at a price of ${number(price)} dollars: ${percent(poolLoss(r))}`}>
        {[0, -0.2, -0.4].map((tick) => <g key={tick}><line className="bc-grid" x1={44} x2={390} y1={y(tick)} y2={y(tick)} /><text x={38} y={y(tick) + 4} textAnchor="end" className="is-small">{number(tick * 100)}%</text></g>)}
        <polyline className="bc-theory" points={line} />
        <line className="bc-target" x1={x(2000)} x2={x(2000)} y1={y(0)} y2={158} />
        <text x={x(2000)} y={14} textAnchor="middle" className="is-small">price at the start</text>
        <circle className="bc-speck is-now" cx={x(price)} cy={y(poolLoss(r))} r={7} />
        {[0, 2000, 4000, 6000, 8000, 10000].map((tick) => <text key={tick} x={x(tick)} y={172} textAnchor="middle" className="is-small">{tick ? `${tick / 1000}k` : "0"}</text>)}
        <text x={217} y={190} textAnchor="middle" className="is-small">Price of ETH in dollars</text>
      </svg>
      <Stats
        items={[
          ["If you had kept both", `$${number(price + 2000)}`],
          ["Your share of the pool", `$${number(eth * price + dollars)}`],
          ["It holds", `${number(eth, 3)} ETH, $${number(dollars)}`],
          ["Difference", <span key="loss" className={price === 2000 ? undefined : "is-wrong"}>{percent(poolLoss(r))}</span>],
        ]}
      />
      <p className="bc-note">Trading fees are not counted here. They are what the owner gets for taking this loss.</p>
    </Demo>
  );
}

/* ---------- Pieces of a polynomial ---------- */

const PRIME = 97;
const PLAIN: [number, number][] = [..."HELP"].map((letter, index) => [index + 1, letter.charCodeAt(0)]);
const PIECES: [number, number][] = Array.from({ length: 8 }, (_, index) => [index + 1, through(PLAIN, index + 1, PRIME)]);

export function ErasureDemo() {
  const [lost, setLost] = useState<Set<number>>(new Set());
  const [asks, setAsks] = useState(5);
  const left = PIECES.filter((_, index) => !lost.has(index));
  const enough = left.length >= 4;
  const back = enough ? PLAIN.map((_, index) => String.fromCharCode(through(left.slice(0, 4), index + 1, PRIME))).join("") : "?";
  const flip = (index: number) => {
    const next = new Set(lost);
    if (!next.delete(index)) next.add(index);
    setLost(next);
  };
  const scatter = () => {
    const random = seeded(Date.now());
    const order = PIECES.map((_, index) => index).sort(() => random() - 0.5);
    setLost(new Set(order.slice(0, 4)));
  };
  return (
    <Demo title="Lose half of the data and get it back" hint="The word HELP is four numbers. They fix one polynomial, and its next four values are stored as well. Press pieces to lose them. Any four that are left bring the word back." onReset={() => { setLost(new Set()); setAsks(5); }}>
      <div className="bc-pieces">
        {PIECES.map(([x, y], index) => (
          <button type="button" key={x} aria-pressed={lost.has(index)} aria-label={`Piece ${x}, ${lost.has(index) ? "lost" : `value ${y}`}`} onClick={() => flip(index)}>
            <small>f({x})</small><b>{lost.has(index) ? "lost" : y}</b><small>{index < 4 ? `letter ${String.fromCharCode(PLAIN[index][1])}` : "extra"}</small>
          </button>
        ))}
      </div>
      <div className="bc-verdict" aria-live="polite">
        <Status ok={enough} yes={`${left.length} pieces left. The word is ${back}`} no={`Only ${left.length} left. Every word would be possible`} />
        <button type="button" onClick={scatter}>Lose any four at random</button>
      </div>
      <Slider label="Random pieces a phone asks for" min={1} max={30} value={asks} onChange={setAsks} />
      <Stats items={[["Pieces needed", "any 4 of 8"], ["A cheat must hide at least", "5 of 8"], ["Chance that the phone does not notice", `less than ${asks < 7 ? percent(0.5 ** asks, 1) : `1 in ${number(2 ** asks)}`}`]]} />
    </Demo>
  );
}

