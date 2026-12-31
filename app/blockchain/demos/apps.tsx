"use client";

import { ArrowLeftRight, Eye, Pause, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { ESCROW, VAULT_BAD, VAULT_GOOD } from "../code";
import { sha256 } from "../crypto";
import { bb84, blockFullness, GROUP, nextBaseFee, schnorr, seeded, swap } from "../models";
import { Choice, Code, Demo, Hash, Log, number, percent, Slider, Stats, Status, useBeat } from "../ui";

/* ---------- UTXO wallet ---------- */

type Note = { id: number; coins: number };
const NOTES: Note[] = [{ id: 1, coins: 7 }, { id: 2, coins: 4 }, { id: 3, coins: 2 }, { id: 4, coins: 1 }];

export function UtxoDemo() {
  const [notes, setNotes] = useState(NOTES);
  const [amount, setAmount] = useState(5);
  const [log, setLog] = useState<string[]>([]);
  const fee = 0.5;
  const used: Note[] = [];
  for (const note of [...notes].sort((a, b) => a.coins - b.coins).reverse()) {
    if (used.reduce((sum, item) => sum + item.coins, 0) >= amount + fee) break;
    used.push(note);
  }
  const inside = used.reduce((sum, note) => sum + note.coins, 0);
  const change = inside - amount - fee;
  const can = change >= 0;
  const balance = notes.reduce((sum, note) => sum + note.coins, 0);
  return (
    <Demo title="Pay with coins that cannot be cut" hint="In Bitcoin a wallet holds separate pieces, like notes in a purse. A piece is always spent whole, and the rest comes back as change. Choose an amount and pay a few times." onReset={() => { setNotes(NOTES); setAmount(5); setLog([]); }}>
      <Slider label="Amount to pay Bala" min={0.5} max={14} step={0.5} value={amount} show={`${amount} coins`} onChange={setAmount} />
      <div className="bc-utxo">
        <div>
          <span className="bc-label">Asha&rsquo;s wallet, {balance} coins</span>
          <ul>{notes.map((note) => <li key={note.id} className={can && used.includes(note) ? "is-used" : undefined}>{note.coins}</li>)}</ul>
        </div>
        <div>
          <span className="bc-label">Inputs, spent whole</span>
          <ul>{can ? used.map((note) => <li key={note.id} className="is-used">{note.coins}</li>) : <li className="is-none">Not enough</li>}</ul>
        </div>
        <div>
          <span className="bc-label">Outputs, new pieces</span>
          <ul>
            {can && <li className="is-out">{amount}<small>to Bala</small></li>}
            {can && change > 0 && <li className="is-change">{change}<small>change to Asha</small></li>}
            {can && <li className="is-fee">{fee}<small>fee to miner</small></li>}
          </ul>
        </div>
      </div>
      <div className="bc-buttons">
        <button
          type="button"
          className="bc-main"
          disabled={!can}
          onClick={() => {
            const next = notes.filter((note) => !used.includes(note));
            if (change > 0) next.push({ id: Math.max(...notes.map((note) => note.id)) + 1, coins: change });
            setNotes(next);
            setLog([`Spent ${used.map((note) => note.coins).join(" + ")}. Bala got ${amount}, the miner ${fee}, and ${change} came back.`, ...log].slice(0, 4));
          }}
        >
          Pay Bala
        </button>
        {!can && <Status ok={false} yes="" no="Asha does not have this much" />}
      </div>
      <Log lines={log} empty="No payment yet." />
    </Demo>
  );
}

/* ---------- Escrow contract ---------- */

type EscrowState = "Created" | "Funded" | "Released" | "Refunded";
type Call = "deposit" | "confirmDelivery" | "refund";
const lineOf = (text: string) => ESCROW.split("\n").findIndex((line) => line.includes(text)) + 1;
const spanOf = (call: Call) => {
  const start = lineOf(`function ${call}`);
  const lines = ESCROW.split("\n");
  let end = start;
  while (lines[end - 1] !== "    }") end += 1;
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
};

export function EscrowDemo() {
  const start = { state: "Created" as EscrowState, buyer: 10, seller: 2, held: 0 };
  const [now, setNow] = useState(start);
  const [who, setWho] = useState<"buyer" | "seller" | "stranger">("buyer");
  const [lines, setLines] = useState<number[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const price = 4;
  const call = (name: Call) => {
    setLines(spanOf(name));
    const needs = name === "refund" ? "seller" : "buyer";
    const from: EscrowState = name === "deposit" ? "Created" : "Funded";
    const say = (text: string) => setLog((old) => [text, ...old].slice(0, 6));
    if (who !== needs) return say(`${name}() called by the ${who}: reverted, "only ${needs}". Nothing changed.`);
    if (now.state !== from) return say(`${name}() called by the ${who}: reverted, "wrong state". Nothing changed.`);
    if (name === "deposit") setNow({ ...now, state: "Funded", buyer: now.buyer - price, held: price });
    if (name === "confirmDelivery") setNow({ ...now, state: "Released", held: 0, seller: now.seller + price });
    if (name === "refund") setNow({ ...now, state: "Refunded", held: 0, buyer: now.buyer + price });
    say(`${name}() called by the ${who}: done. Event Moved(${name === "deposit" ? "Funded" : name === "refund" ? "Refunded" : "Released"}).`);
  };
  const place: Record<EscrowState, [number, number]> = { Created: [58, 60], Funded: [198, 60], Released: [338, 28], Refunded: [338, 92] };
  return (
    <Demo title="An escrow that no one can cheat" hint="The contract holds the buyer's money until delivery. Choose who you are and call its functions, in the right or the wrong order. The code that runs is marked below." onReset={() => { setNow(start); setLines([]); setLog([]); setWho("buyer"); }}>
      <svg className="bc-svg bc-states" viewBox="0 0 400 122" role="img" aria-label={`The contract is in the state ${now.state}`}>
        <path d="M108 60H146" /><path d="M248 54L286 36" /><path d="M248 66L286 84" />
        <text x={127} y={36} textAnchor="middle" className="is-small">deposit</text>
        <text x={252} y={34} textAnchor="middle" className="is-small">confirm</text>
        <text x={252} y={96} textAnchor="middle" className="is-small">refund</text>
        {(Object.keys(place) as EscrowState[]).map((name) => (
          <g key={name} className={now.state === name ? "is-now" : undefined} transform={`translate(${place[name][0]} ${place[name][1]})`}>
            <rect x={-50} y={-17} width={100} height={34} rx={17} />
            <text y={5} textAnchor="middle">{name}</text>
          </g>
        ))}
      </svg>
      <Choice label="You are" value={who} options={[["buyer", "The buyer"], ["seller", "The seller"], ["stranger", "A stranger"]]} onChange={setWho} />
      <div className="bc-buttons">
        <button type="button" onClick={() => call("deposit")}>deposit()</button>
        <button type="button" onClick={() => call("confirmDelivery")}>confirmDelivery()</button>
        <button type="button" onClick={() => call("refund")}>refund()</button>
      </div>
      <Stats items={[["Buyer", `${now.buyer} ETH`], ["Held by contract", `${now.held} ETH`], ["Seller", `${now.seller} ETH`]]} />
      <Log lines={log} empty="No call yet. The price is 4 ETH." />
      <Code label="Escrow.sol" text={ESCROW} active={lines} />
    </Demo>
  );
}

/* ---------- Fees ---------- */

export function FeeDemo() {
  const start = [{ base: 20, full: 0.5 }];
  const [demand, setDemand] = useState(0.5);
  const [blocks, setBlocks] = useState(start);
  const [running, setRunning] = useState(false);
  const next = () =>
    setBlocks((old) => {
      const last = old[old.length - 1];
      const base = Math.max(0.1, nextBaseFee(last.base, last.full));
      return [...old, { base, full: blockFullness(demand, base) }].slice(-40);
    });
  useBeat(running, 260, next);
  const last = blocks[blocks.length - 1];
  const top = Math.max(40, ...blocks.map((block) => block.base)) * 1.1;
  const x = (index: number) => 40 + (index / 39) * 350;
  const y = (value: number) => 130 - (value / top) * 112;
  const offset = 40 - blocks.length;
  return (
    <Demo title="How the base fee finds its level" hint="Every block has a target: half full. Above the target the base fee rises, below it falls, by at most 12.5% per block. Press Run, then raise the demand." onReset={() => { setBlocks(start); setDemand(0.5); setRunning(false); }}>
      <Slider label="Demand for block space" min={0.1} max={2} step={0.05} value={demand} show={`${number(demand / 0.5, 1)} times normal`} onChange={setDemand} />
      <svg className="bc-svg bc-plot" viewBox="0 0 400 216" role="img" aria-label={`Base fee now ${number(last.base, 1)} gwei, last block ${percent(last.full, 0)} full`}>
        {[0, 0.5, 1].map((part) => (
          <g key={part}>
            <line className={part ? "bc-grid" : "bc-axis"} x1={40} x2={392} y1={y(part * top)} y2={y(part * top)} />
            <text x={34} y={y(part * top) + 4} textAnchor="end" className="is-small">{number(part * top)}</text>
          </g>
        ))}
        <text x={42} y={12} className="is-small">Base fee, gwei</text>
        <polyline className="bc-line" points={blocks.map((block, index) => `${x(index + offset)},${y(block.base)}`).join(" ")} />
        <circle className="bc-point is-now" cx={x(39)} cy={y(last.base)} r={5} />
        <text x={42} y={152} className="is-small">How full each block is. The line marks the target</text>
        {blocks.map((block, index) => (
          <rect key={index} className="bc-bar" x={x(index + offset) - 3} width={6} y={210 - block.full * 48} height={Math.max(1, block.full * 48)} rx={2} data-tip={`${percent(block.full, 0)} full|Base fee ${number(block.base, 1)} gwei`} />
        ))}
        <line className="bc-target" x1={36} x2={394} y1={186} y2={186} />
      </svg>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={() => setRunning(!running)}>{running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {running ? "Pause" : "Run"}</button>
        <button type="button" onClick={next} disabled={running}>One block</button>
      </div>
      <Stats items={[["Base fee", `${number(last.base, 1)} gwei`], ["Last block", `${percent(last.full, 0)} full`], ["A simple payment, 21,000 gas", `${number((last.base * 21000) / 1e9, 6)} ETH`]]} />
      <p className="bc-note">The rule for the fee is Ethereum&rsquo;s own (EIP-1559). How people react to a high fee is a simple assumption of this model.</p>
    </Demo>
  );
}

/* ---------- Exchange ---------- */

export function AmmDemo() {
  const start = { x: 100, y: 200000 };
  const [pool, setPool] = useState(start);
  const [amount, setAmount] = useState(10);
  const [log, setLog] = useState<string[]>([]);
  const trade = swap(pool.x, pool.y, amount);
  const k = pool.x * pool.y;
  const maxX = 260;
  const maxY = 420000;
  const px = (value: number) => 44 + (value / maxX) * 346;
  const py = (value: number) => 176 - (value / maxY) * 160;
  const curve = Array.from({ length: 90 }, (_, index) => k / maxY + (index / 89) * (maxX - k / maxY)).map((value) => `${px(value)},${py(k / value)}`).join(" ");
  return (
    <Demo title="Trade against a formula" hint="There is no seller here. A pool holds two tokens and keeps x times y the same. Choose how much ETH to sell and see how a big trade moves the price against you." onReset={() => { setPool(start); setAmount(10); setLog([]); }}>
      <Slider label="ETH to sell" min={1} max={80} value={amount} show={`${amount} ETH`} onChange={setAmount} />
      <svg className="bc-svg bc-plot" viewBox="0 0 400 214" role="img" aria-label="Curve of the pool with the point before and after the trade">
        <line className="bc-axis" x1={44} x2={392} y1={176} y2={176} />
        <line className="bc-axis" x1={44} x2={44} y1={14} y2={176} />
        <polyline className="bc-line is-quiet" points={curve} />
        <path className="bc-move" d={`M${px(pool.x)} ${py(pool.y)}V${py(trade.y)}H${px(trade.x)}`} />
        <circle className="bc-point" cx={px(pool.x)} cy={py(pool.y)} r={5.5} />
        <circle className="bc-point is-now" cx={px(trade.x)} cy={py(trade.y)} r={6.5} />
        <text x={px(pool.x) - 9} y={py(pool.y) + 14} textAnchor="end" className="is-small">now</text>
        <text x={px(trade.x) + 9} y={py(trade.y) - 9} className="is-small">after your trade</text>
        <text x={218} y={204} textAnchor="middle" className="is-small">ETH in the pool</text>
        <text x={44} y={8} className="is-small">USD tokens in the pool</text>
        {[0, 100, 200].map((tick) => <text key={tick} x={px(tick)} y={190} textAnchor="middle" className="is-small">{tick}</text>)}
        {[200000, 400000].map((tick) => <text key={tick} x={39} y={py(tick) + 4} textAnchor="end" className="is-small">{tick / 1000}k</text>)}
      </svg>
      <Stats items={[["Price before", `$${number(trade.spot)}`], ["You get", `$${number(trade.out)}`], ["Your real price", `$${number(trade.paid)}`], ["Lost to fee and movement", percent(trade.impact)]]} />
      <div className="bc-buttons">
        <button type="button" className="bc-main" disabled={trade.x > 240} onClick={() => { setPool({ x: trade.x, y: trade.y }); setLog([`Sold ${amount} ETH for $${number(trade.out)}. New price $${number(trade.y / trade.x)}.`, ...log].slice(0, 4)); }}>
          <ArrowLeftRight size={16} aria-hidden="true" /> Sell {amount} ETH
        </button>
        {trade.x > 240 && <span className="bc-live">The pool is far out of balance. Reset to start again.</span>}
      </div>
      <Log lines={log} empty="No trade yet." />
      <p className="bc-note">A fee of 0.3% stays in the pool for the people who supplied the tokens. All prices are made up for the lesson.</p>
    </Demo>
  );
}

/* ---------- Payment channel ---------- */

export function ChannelDemo() {
  const [stage, setStage] = useState<"shut" | "open" | "closed">("shut");
  const [asha, setAsha] = useState(10);
  const [payments, setPayments] = useState(0);
  const bala = 20 - asha;
  const pay = (coins: number) => {
    setAsha(asha - coins);
    setPayments(payments + 1);
  };
  return (
    <Demo title="Many payments, two transactions" hint="Asha and Bala lock 10 coins each on the chain, then pay each other as often as they like by signing a new split. Only opening and closing go on the chain." onReset={() => { setStage("shut"); setAsha(10); setPayments(0); }}>
      <div className={`bc-channel is-${stage}`}>
        <div><b>Asha</b><span>{asha} coins</span></div>
        <div className="bc-tube" aria-hidden="true">
          <i style={{ width: `${(asha / 20) * 100}%` }} />
          {payments > 0 && stage === "open" && <em key={payments} />}
        </div>
        <div><b>Bala</b><span>{bala} coins</span></div>
      </div>
      <div className="bc-buttons">
        {stage === "shut" && <button type="button" className="bc-main" onClick={() => setStage("open")}>Open the channel</button>}
        {stage === "open" && (
          <>
            <button type="button" disabled={asha < 1} onClick={() => pay(1)}>Asha pays 1</button>
            <button type="button" disabled={bala < 1} onClick={() => pay(-1)}>Bala pays 1</button>
            <button type="button" onClick={() => setPayments(payments + 100)}>100 small payments back and forth</button>
            <button type="button" className="bc-main" onClick={() => setStage("closed")}>Close the channel</button>
          </>
        )}
        {stage === "closed" && <Status ok yes={`Settled on the chain: Asha ${asha}, Bala ${bala}`} no="" />}
      </div>
      <Stats items={[["Payments made", number(payments)], ["Transactions on the chain", stage === "shut" ? 0 : stage === "open" ? 1 : 2], ["Without a channel", number(payments)]]} />
    </Demo>
  );
}

/* ---------- Throughput ---------- */

export function ThroughputDemo() {
  const [size, setSize] = useState(1.5);
  const [seconds, setSeconds] = useState(600);
  const [bytes, setBytes] = useState(300);
  const tps = (size * 1e6) / bytes / seconds;
  const year = (size * 31536000) / seconds / 1000;
  const steps = [2, 10, 12, 30, 60, 150, 300, 600];
  return (
    <Demo title="Why not just make blocks bigger?" hint="Move the three sliders. Speed goes up quickly, and so does the disk space that every full node must add each year. That is what pushes small participants out.">
      <div className="bc-three">
        <Slider label="Block size" min={0.5} max={64} step={0.5} value={size} show={`${size} MB`} onChange={setSize} />
        <Slider label="Time between blocks" min={0} max={7} value={steps.indexOf(seconds)} show={seconds < 60 ? `${seconds} s` : `${number(seconds / 60, seconds % 60 ? 1 : 0)} min`} onChange={(value) => setSeconds(steps[value])} />
        <Slider label="Size of one transaction" min={20} max={600} step={10} value={bytes} show={`${bytes} bytes`} onChange={setBytes} />
      </div>
      <Stats items={[["Speed", `${number(tps, tps < 10 ? 1 : 0)} per second`], ["New data for each node", year >= 1000 ? `${number(year / 1000, 1)} TB a year` : `${number(year)} GB a year`]]} />
      <p className="bc-note">The first setting is close to Bitcoin. A rollup shrinks what each transaction needs on the main chain: move the last slider down to see the effect.</p>
    </Demo>
  );
}

/* ---------- Zero knowledge ---------- */

export function CaveDemo() {
  const [knows, setKnows] = useState(false);
  const [round, setRound] = useState<{ path: "left" | "right"; ask: "left" | "right"; ok: boolean } | null>(null);
  const [passed, setPassed] = useState(0);
  const [caught, setCaught] = useState(false);
  const [turn, setTurn] = useState(0);
  const play = (times: number) => {
    let good = passed;
    let last = round;
    for (let i = 0; i < times; i += 1) {
      const side = () => (Math.random() < 0.5 ? "left" : "right") as "left" | "right";
      const path = side();
      const ask = side();
      const ok = knows || path === ask;
      last = { path, ask, ok };
      if (!ok) { setCaught(true); break; }
      good += 1;
    }
    setRound(last);
    setPassed(good);
    setTurn(turn + 1);
  };
  const clear = () => { setRound(null); setPassed(0); setCaught(false); };
  const route = round && {
    left: "M200 190V140C96 140 70 96 86 60C98 34 150 26 200 26",
    right: "M200 190V140C304 140 330 96 314 60C302 34 250 26 200 26",
  };
  const back = { left: "C150 26 98 34 86 60C70 96 96 140 200 140V190", right: "C250 26 302 34 314 60C330 96 304 140 200 140V190" };
  return (
    <Demo title="Prove you know a secret without telling it" hint="Peggy says she knows the word that opens the door deep in the cave. She walks in by a side you cannot see. You shout the side she must come out from. Without the word she can obey only if she guessed your call." onReset={() => { clear(); setKnows(false); }}>
      <Choice label="Peggy" value={knows ? "yes" : "no"} options={[["no", "Is bluffing"], ["yes", "Knows the word"]]} onChange={(value) => { setKnows(value === "yes"); clear(); }} />
      <svg className="bc-svg bc-cave" viewBox="0 0 400 200" role="img" aria-label="A ring shaped cave with a door at the far end">
        <path className="bc-rock" d="M200 196V140C96 140 70 96 86 60C98 34 150 26 200 26C250 26 302 34 314 60C330 96 304 140 200 140" />
        <rect className="bc-door" x={195} y={10} width={10} height={32} rx={2} />
        <text x={200} y={60} textAnchor="middle" className="is-small">secret door</text>
        <text x={38} y={90} textAnchor="middle">Left</text>
        <text x={364} y={90} textAnchor="middle">Right</text>
        {round && route && (
          <g key={turn}>
            <circle r={7} className="bc-walker">
              <animateMotion dur={round.ok ? "2.4s" : "1.2s"} fill="freeze" path={round.ok ? route[round.path] + back[round.ask] : route[round.path]} />
            </circle>
            <text x={200} y={112} textAnchor="middle" className="bc-call">You called: {round.ask}</text>
          </g>
        )}
      </svg>
      <div className="bc-buttons">
        <button type="button" className="bc-main" disabled={caught} onClick={() => play(1)}>Play one round</button>
        <button type="button" disabled={caught} onClick={() => play(20)}>Play 20 rounds</button>
        <span aria-live="polite">
          {round && <Status ok={round.ok} yes={`She came out on the ${round.ask}`} no={`She was on the ${round.path}: caught bluffing`} />}
        </span>
      </div>
      <Stats items={[["Rounds passed", passed], ["Chance that a bluffer gets this far", passed === 0 ? "100%" : passed < 14 ? percent(0.5 ** passed, passed < 7 ? 1 : 3) : `1 in ${number(2 ** passed)}`]]} />
    </Demo>
  );
}

export function SchnorrDemo() {
  const { p, q, g } = GROUP;
  const [x, setX] = useState(357);
  const [r, setR] = useState(128);
  const [c, setC] = useState(41);
  const [lie, setLie] = useState(false);
  const { y, t, right } = schnorr(x, r, c);
  const real = schnorr(x, r, c);
  const s = lie ? (real.s + 5) % q : real.s;
  const left = lie ? schnorr(s, 0, 0).y : real.left;
  return (
    <Demo title="The same idea with numbers" hint="This is the Schnorr identification protocol, with numbers small enough to read. The secret x never leaves Peggy, yet Victor's check works only if she knows it.">
      <div className="bc-three">
        <Slider label="Peggy's secret x" min={1} max={q - 1} value={x} onChange={setX} />
        <Slider label="Her random number r" min={1} max={q - 1} value={r} onChange={setR} />
        <Slider label="Victor's challenge c" min={1} max={q - 1} value={c} onChange={setC} />
      </div>
      <ol className="bc-math">
        <li><span>Everyone knows</span><code>p = {p}, q = {q}, g = {g}, and y = g^x mod p = {y}</code></li>
        <li><span>Peggy sends</span><code>t = g^r mod p = {t}</code></li>
        <li><span>Victor asks</span><code>c = {c}</code></li>
        <li><span>Peggy answers</span><code>s = r + c·x mod q = {s}</code></li>
        <li><span>Victor checks</span><code>g^s = {left} and t·y^c = {right}</code></li>
      </ol>
      <div className="bc-verdict">
        <Status ok={left === right} yes="Equal: she knows x" no="Not equal: proof refused" />
        <button type="button" aria-pressed={lie} onClick={() => setLie(!lie)}>Let Peggy answer without knowing x</button>
      </div>
    </Demo>
  );
}

/* ---------- Atomic swap ---------- */

const SECRET = "monsoon-1857";
type SwapState = { step: number; hours: number; a: "none" | "locked" | "claimed" | "refunded"; b: "none" | "locked" | "claimed" | "refunded" };

export function SwapDemo() {
  const start: SwapState = { step: 0, hours: 0, a: "none", b: "none" };
  const [now, setNow] = useState(start);
  const lock = useMemo(() => sha256(SECRET), []);
  const { step, hours, a, b } = now;
  const known = b === "claimed";
  const wait = () => {
    const next = { ...now, hours: hours + 12 };
    if (next.b === "locked" && next.hours >= 24) next.b = "refunded";
    if (next.a === "locked" && next.hours >= 48) next.a = "refunded";
    setNow(next);
  };
  const over = (a === "claimed" || a === "refunded") && b !== "locked";
  const word = { none: "Empty", locked: "Locked", claimed: "Claimed", refunded: "Sent back" };
  const result = !over ? "" : a === "claimed" && b === "claimed" ? "Both were paid. The swap is complete." : a === "refunded" && b === "claimed" ? "Bala slept past his limit. Alice has both. He must claim in time." : "Nobody lost anything. Both got their own coins back.";
  return (
    <Demo title="Swap coins across two chains" hint="Alice has coins on chain A and wants Bala's coins on chain B. One secret opens both locks, and each lock has a time limit. Go through the steps, or stop half way and let time pass." onReset={() => setNow(start)}>
      <div className="bc-swap">
        {([["Chain A", "Alice's 1 A-coin, for Bala", a, 48], ["Chain B", "Bala's 20 B-coins, for Alice", b, 24]] as const).map(([name, what, state, limit]) => (
          <div key={name} className={`is-${state}`}>
            <h4>{name}</h4>
            <span>{what}</span>
            <svg viewBox="0 0 60 64" aria-hidden="true"><path className="bc-shackle" d="M18 30V20a12 12 0 0 1 24 0V30" /><rect x={10} y={29} width={40} height={30} rx={6} /></svg>
            <b>{word[state]}</b>
            <small>{state === "locked" ? `goes back in ${limit - hours} hours` : `time limit ${limit} hours`}</small>
          </div>
        ))}
      </div>
      <Hash label="Lock on both chains: the hash of Alice's secret" value={lock} />
      <p className="bc-note" aria-live="polite">Secret seen by everyone: <code>{known ? SECRET : "not yet"}</code>. Hours passed: {hours}.</p>
      <div className="bc-buttons">
        {step === 0 && <button type="button" className="bc-main" onClick={() => setNow({ ...now, step: 1, a: "locked" })}>1. Alice locks on chain A</button>}
        {step === 1 && a === "locked" && <button type="button" className="bc-main" disabled={hours >= 24} onClick={() => setNow({ ...now, step: 2, b: "locked", hours: 0 })}>2. Bala locks on chain B</button>}
        {step === 2 && b === "locked" && <button type="button" className="bc-main" onClick={() => setNow({ ...now, step: 3, b: "claimed" })}>3. Alice claims with the secret</button>}
        {step === 3 && a === "locked" && <button type="button" className="bc-main" onClick={() => setNow({ ...now, step: 4, a: "claimed" })}>4. Bala uses the same secret</button>}
        {!over && step > 0 && <button type="button" onClick={wait}>Let 12 hours pass</button>}
        {over && <Status ok={!result.includes("slept")} yes={result} no={result} />}
      </div>
    </Demo>
  );
}

/* ---------- Reentrancy ---------- */

export function ReentrancyDemo() {
  const [safe, setSafe] = useState(false);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  // Each round: the vault pays 1 coin, and the thief's program calls withdraw again before the vault goes on.
  const steps = useMemo(() => {
    const list = [{ line: 0, vault: 6, thief: 0, book: 1, text: "The vault holds 6 coins: 5 from other people and 1 from the thief." }];
    let vault = 6, thief = 0, book = 1;
    const push = (line: number, text: string) => list.push({ line, vault, thief, book, text });
    for (let depth = 1; ; depth += 1) {
      push(2, `Call ${depth}: the vault reads the thief's balance: ${book}.`);
      if (book === 0) { push(3, "Balance is 0, so the call is refused. The thief leaves with only their own coin."); break; }
      if (vault === 0) { push(4, "The vault is empty. The thief's program stops calling and keeps all 6 coins."); break; }
      if (safe) { book = 0; push(4, "The vault writes the new balance first: 0."); }
      vault -= 1; thief += 1;
      push(safe ? 5 : 4, `The vault pays 1 coin. This starts the thief's program, which calls withdraw() again${safe ? "." : " before the balance is updated."}`);
    }
    return list;
  }, [safe]);
  const now = steps[step];
  useBeat(running, 900, () => { if (step < steps.length - 1) setStep(step + 1); else setRunning(false); });
  return (
    <Demo title="Empty a vault with one mistake" hint="Two versions of the same function. Only the order of two lines is different. Run the attack on both." onReset={() => { setStep(0); setRunning(false); }}>
      <Choice label="Version" value={safe ? "safe" : "bad"} options={[["bad", "With the mistake"], ["safe", "Repaired"]]} onChange={(value) => { setSafe(value === "safe"); setStep(0); setRunning(false); }} />
      <Code label={safe ? "Repaired: update, then pay" : "Mistake: pay, then update"} text={safe ? VAULT_GOOD : VAULT_BAD} active={now.line ? [now.line] : undefined} />
      <div className="bc-coins" aria-hidden="true">
        {([["Vault", now.vault], ["Thief", now.thief]] as const).map(([name, coins]) => (
          <div key={name}><span>{name}</span><p>{Array.from({ length: coins }, (_, index) => <i key={index} />)}</p></div>
        ))}
      </div>
      <Stats items={[["In the vault", now.vault], ["With the thief", now.thief], ["Thief's balance in the vault's book", now.book]]} />
      <p className="bc-note" aria-live="polite">{now.text}</p>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={() => { if (step >= steps.length - 1) setStep(0); setRunning(!running); }}>{running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {running ? "Pause" : "Run the attack"}</button>
        <button type="button" disabled={running || step >= steps.length - 1} onClick={() => setStep(step + 1)}>One step</button>
      </div>
    </Demo>
  );
}

/* ---------- Quantum keys ---------- */

const BASES = ["+", "×"];
const ARROWS = [["↑", "→"], ["↗", "↘"]];

export function Bb84Demo() {
  const [eve, setEve] = useState(false);
  const [photons, setPhotons] = useState(() => bb84(200, false, seeded(3)));
  const send = (spy: boolean) => setPhotons(bb84(200, spy, Math.random));
  const kept = photons.filter((photon) => photon.kept);
  const errors = kept.filter((photon) => photon.error).length;
  const rate = kept.length ? errors / kept.length : 0;
  const some = photons.slice(0, 16);
  const row = (name: string, cell: (photon: (typeof some)[number]) => string) => (
    <tr>
      <th scope="row">{name}</th>
      {some.map((photon, index) => <td key={index} className={photon.error ? "is-wrong" : photon.kept ? "is-kept" : undefined}>{cell(photon)}</td>)}
    </tr>
  );
  return (
    <Demo title="Catch a spy with physics" hint="Asha sends single particles of light, each prepared in one of two bases. Bala measures in a base he picks at random. They keep only the places where the bases were equal. A spy who measures on the way leaves errors behind.">
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={() => send(eve)}>Send 200 new photons</button>
        <button type="button" aria-pressed={eve} onClick={() => { setEve(!eve); send(!eve); }}><Eye size={16} aria-hidden="true" /> {eve ? "Spy is listening" : "Put a spy on the line"}</button>
      </div>
      <div className="bc-table bc-photons" tabIndex={0} role="region" aria-label="The first 16 photons">
        <table>
          <caption>The first 16 of 200 photons. Kept places are marked</caption>
          <tbody>
            {row("Asha's bit", (photon) => String(photon.bit))}
            {row("Asha's base", (photon) => BASES[photon.aliceBase])}
            {row("Photon", (photon) => ARROWS[photon.aliceBase][photon.bit])}
            {eve && row("Spy's base", (photon) => BASES[photon.eveBase])}
            {row("Bala's base", (photon) => BASES[photon.bobBase])}
            {row("Bala's bit", (photon) => String(photon.bobBit))}
            {row("Kept", (photon) => (photon.kept ? (photon.error ? "✗" : "✓") : ""))}
          </tbody>
        </table>
      </div>
      <Stats items={[["Bits kept", `${kept.length} of 200`], ["Errors in kept bits", `${errors}, or ${percent(rate)}`]]} />
      <Status ok={rate < 0.11} yes="Few errors: the key can be used" no="Too many errors: someone listened, so drop this key" />
    </Demo>
  );
}
