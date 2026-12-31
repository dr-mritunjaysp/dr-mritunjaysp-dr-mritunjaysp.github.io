"use client";

import { Pause, Play, StepForward } from "lucide-react";
import { useState } from "react";
import { nextProposer } from "../models";
import { Choice, Demo, Log, percent, Stats, Status, useBeat } from "../ui";

/* ---------- One block after another with CometBFT ---------- */

const VALIDATORS = ["Asha", "Bala", "Chitra", "Dev", "Esha"];
const POWER = [30, 25, 20, 15, 10];
const TOTAL = 100;
const STEPS = ["Propose", "Prevote", "Precommit", "Commit"] as const;
const SEAT = VALIDATORS.map((_, index) => {
  const angle = ((index * 72 - 90) * Math.PI) / 180;
  return [200 + 118 * Math.cos(angle), 128 + 92 * Math.sin(angle)] as const;
});

type Comet = { height: number; round: number; step: number; priority: number[]; proposer: number; wins: number[]; seen: boolean };
const turn = nextProposer(POWER.map(() => 0), POWER);
const FIRST: Comet = { height: 1, round: 0, step: 0, priority: turn.priority, proposer: turn.proposer, wins: POWER.map(() => 0), seen: false };

export function CometDemo() {
  const [now, setNow] = useState(FIRST);
  const [off, setOff] = useState<Set<number>>(new Set());
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const awake = POWER.reduce((sum, power, index) => sum + (off.has(index) ? 0 : power), 0);
  const enough = awake * 3 > TOTAL * 2;
  const say = (text: string) => setLog((old) => [text, ...old].slice(0, 5));
  const pass = (from: Comet, change: Partial<Comet>) => {
    const next = nextProposer(from.priority, POWER);
    setNow({ ...from, priority: next.priority, proposer: next.proposer, step: 0, seen: false, ...change });
  };
  const next = () => {
    const name = VALIDATORS[now.proposer];
    if (now.step === 0) {
      if (off.has(now.proposer)) {
        say(`Height ${now.height}: ${name} is off, so no block came in time. Next round, next proposer.`);
        pass(now, { round: now.round + 1 });
      } else {
        say(`Height ${now.height}: ${name} proposes a block.`);
        setNow({ ...now, step: 1, seen: true });
      }
    } else if (now.step === 1 || now.step === 2) {
      const vote = now.step === 1 ? "prevotes" : "precommits";
      if (enough) {
        say(`${percent(awake / TOTAL, 0)} of the power sent ${vote}. More than two thirds, go on.`);
        setNow({ ...now, step: now.step + 1 });
      } else {
        say(`Only ${percent(awake / TOTAL, 0)} of the power sent ${vote}. The chain waits and tries again.`);
        pass(now, { round: now.round + 1 });
      }
    } else {
      say(`Block ${now.height} is committed. It is final at once.`);
      pass(now, { height: now.height + 1, round: 0, wins: now.wins.map((value, index) => value + (index === now.proposer ? 1 : 0)) });
    }
  };
  useBeat(running, 1000, next);
  const blocks = now.wins.reduce((sum, value) => sum + value, 0);
  const voting = now.step === 1 || now.step === 2;
  return (
    <Demo title="Make blocks the Cosmos way" hint="Five validators share 100 units of voting power. One proposes, all vote twice, and more than two thirds make the block final. Press a validator to switch it off." onReset={() => { setNow(FIRST); setOff(new Set()); setRunning(false); setLog([]); }}>
      <ol className="bc-phases">{STEPS.map((step, index) => <li key={step} aria-current={index === now.step ? "step" : undefined}>{step}</li>)}</ol>
      <svg className="bc-svg bc-comet" viewBox="0 0 400 262" role="img" aria-label={`Height ${now.height}, round ${now.round}, step ${STEPS[now.step]}`}>
        {SEAT.map(([x, y], index) => <line key={index} className={`bc-wire${off.has(index) ? " is-dashed" : ""}`} x1={x} y1={y} x2={200} y2={128} opacity={off.has(index) ? 0.3 : 1} />)}
        {SEAT.map(([x, y], index) => {
          const sends = now.step === 0 ? false : now.step === 1 && !off.has(index);
          const votes = now.step === 2 && !off.has(index);
          return sends || votes ? <circle key={`${now.height}-${now.round}-${now.step}-${index}`} className={`bc-ballot ${votes ? "is-second" : ""}`} r={6} style={{ offsetPath: `path("M${x} ${y}L200 128")` }} /> : null;
        })}
        <rect className={`bc-comet-block is-step-${now.step}${now.seen ? " is-seen" : ""}`} x={158} y={104} width={84} height={48} rx={9} />
        <text x={200} y={125} textAnchor="middle">Block {now.height}</text>
        <text x={200} y={142} textAnchor="middle" className="is-small">{now.step === 3 ? "final" : now.seen ? `round ${now.round}` : "waiting"}</text>
        {SEAT.map(([x, y], index) => {
          const dark = off.has(index);
          const flip = () => { const copy = new Set(off); if (!copy.delete(index)) copy.add(index); setOff(copy); };
          return (
            <g key={index} role="button" tabIndex={0} aria-pressed={dark} aria-label={`${VALIDATORS[index]}, power ${POWER[index]}, ${dark ? "off" : "on"}`} className={`bc-seat${index === now.proposer ? " is-proposer" : ""}${dark ? " is-off" : ""}`} onClick={flip} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); flip(); } }}>
              <circle cx={x} cy={y} r={29} />
              <text x={x} y={y - 1} textAnchor="middle">{VALIDATORS[index]}</text>
              <text x={x} y={y + 14} textAnchor="middle" className="is-small">{dark ? "off" : POWER[index]}</text>
            </g>
          );
        })}
      </svg>
      <div className="bc-vote" role="img" aria-label={`${percent(voting || now.step === 3 ? awake / TOTAL : 0, 0)} of the power has voted`}>
        <i style={{ width: `${now.step > 0 ? awake : 0}%` }} /><b style={{ left: "66.67%" }} /><span>two thirds</span>
      </div>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={() => setRunning(!running)}>{running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {running ? "Pause" : "Run"}</button>
        <button type="button" disabled={running} onClick={next}><StepForward size={16} aria-hidden="true" /> One step</button>
        <Status ok={enough} yes={`${awake} of 100 are on: blocks go on`} no={`${awake} of 100 are on: the chain stops`} />
      </div>
      <Log lines={log} empty="Nothing yet. The validator with the ring is the next proposer." />
      <Stats items={VALIDATORS.map((name, index) => [`${name}, power ${POWER[index]}`, `${now.wins[index]} ${now.wins[index] === 1 ? "block" : "blocks"}${blocks ? `, ${percent(now.wins[index] / blocks, 0)}` : ""}`])} />
    </Demo>
  );
}

/* ---------- A transfer over IBC ---------- */

type Way = "good" | "asleep" | "lies";
type Ibc = { step: number; hub: number; escrow: number; flying: number; vouchers: number; back: boolean; over: string };
const HOME: Ibc = { step: 0, hub: 20, escrow: 0, flying: 0, vouchers: 0, back: false, over: "" };
const SUM = 5;

export function IbcDemo() {
  const [now, setNow] = useState(HOME);
  const [way, setWay] = useState<Way>("good");
  const [log, setLog] = useState<string[]>([]);
  const { step, hub, escrow, flying, vouchers, back } = now;
  const go = (change: Partial<Ibc>, text: string) => {
    setNow({ ...now, ...change });
    setLog((old) => [text, ...old].slice(0, 6));
  };
  const labels = back ? ["Send the vouchers home", "Relayer carries the packet", "Hub checks and opens the escrow"] : ["Send 5 ATOM", "Relayer carries the packet", "Osmosis checks the proof", "Relayer brings the answer back"];
  const next = () => {
    if (!back) {
      if (step === 0) return go({ step: 1, hub: hub - SUM, escrow: escrow + SUM, flying: SUM }, "The Hub locks 5 ATOM in escrow and writes a commitment: the hash of the packet and its time limit.");
      if (step === 1 && way === "asleep") return go({ step: 0, hub: hub + SUM, escrow: escrow - SUM, flying: 0 }, "No relayer came before the time limit. The Hub is shown a proof that Osmosis has no receipt, and Asha gets her 5 ATOM back.");
      if (step === 1) return go({ step: 2 }, way === "lies" ? "The relayer changes the packet to 500 ATOM and brings it to Osmosis." : "A relayer brings the packet and a Merkle proof to Osmosis. Anybody can run a relayer.");
      if (step === 2 && way === "lies") {
        setWay("good");
        return go({ step: 1 }, "Refused. The hash of the changed packet is not in the state of the Hub. The true packet can still be delivered.");
      }
      if (step === 2) return go({ step: 3, flying: 0, vouchers: vouchers + SUM }, "The light client on Osmosis knows the header of the Hub. The proof fits, so a receipt is written and 5 vouchers are made.");
      return go({ step: 0, back: true }, "The receipt is proved to the Hub. The commitment is deleted: this packet is done.");
    }
    if (step === 0) return go({ step: 1, vouchers: vouchers - SUM, flying: SUM }, "Osmosis destroys the 5 vouchers and writes a commitment.");
    if (step === 1) return go({ step: 2 }, "A relayer brings the packet and its proof to the Hub.");
    return go({ step: 0, back: false, flying: 0, escrow: escrow - SUM, hub: hub + SUM }, "The proof fits. The Hub opens the escrow and Asha has her real ATOM again.");
  };
  const place = step === 0 ? (back ? 292 : 108) : step === 1 ? (back ? 266 : 134) : back ? 134 : 266;
  return (
    <Demo title="Send ATOM to another chain" hint="Asha sends 5 ATOM from the Cosmos Hub to Osmosis with IBC. No company holds the coins on the way. Go step by step, and see what a sleeping or a lying relayer can do." onReset={() => { setNow(HOME); setLog([]); setWay("good"); }}>
      <Choice label="The relayer" value={way} options={[["good", "Does the job"], ["asleep", "Is asleep"], ["lies", "Lies"]]} onChange={setWay} />
      <svg className="bc-svg bc-ibc" viewBox="0 0 400 216" role="img" aria-label={`Hub ${hub} ATOM free and ${escrow} in escrow. Osmosis ${vouchers} vouchers.`}>
        <rect className="bc-frame" x={8} y={8} width={128} height={200} rx={12} />
        <rect className="bc-frame" x={264} y={8} width={128} height={200} rx={12} />
        <text x={72} y={30} textAnchor="middle">Cosmos Hub</text>
        <text x={328} y={30} textAnchor="middle">Osmosis</text>
        {([[20, 42, "Asha's ATOM", hub], [20, 96, "In escrow", escrow], [276, 42, "ATOM vouchers", vouchers]] as const).map(([x, y, name, value]) => (
          <g key={name} className="bc-box" transform={`translate(${x} ${y})`}><rect width={104} height={46} rx={8} /><text x={52} y={18} textAnchor="middle" className="is-small">{name}</text><text key={value} className="bc-pop" x={52} y={37} textAnchor="middle">{value}</text></g>
        ))}
        {([[20, "Osmosis"], [276, "the Hub"]] as const).map(([x, other]) => (
          <g key={x} className="bc-box is-soft" transform={`translate(${x} 152)`}><rect width={104} height={44} rx={8} /><text x={52} y={18} textAnchor="middle" className="is-small">Light client</text><text x={52} y={34} textAnchor="middle" className="is-small">of {other}</text></g>
        ))}
        <path className="bc-wire is-dashed" d="M136 122L264 122" />
        <text x={200} y={176} textAnchor="middle" className="is-small">relayer carries</text>
        <text x={200} y={191} textAnchor="middle" className="is-small">packet and proof</text>
        <g className={`bc-packet${flying ? " is-on" : ""}`} style={{ transform: `translateX(${place}px)` }}>
          <rect x={-22} y={108} width={44} height={28} rx={6} />
          <text x={0} y={127} textAnchor="middle">{way === "lies" && step === 2 ? "500" : SUM}</text>
        </g>
      </svg>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={next}>{step === 1 && way === "asleep" && !back ? "Let the time limit pass" : labels[step]}</button>
        <Status ok={escrow === vouchers + flying} yes={`Escrow ${escrow} = vouchers ${vouchers} + on the way ${flying}`} no="Not covered" />
      </div>
      <Log lines={log} empty="Nothing sent yet." />
    </Demo>
  );
}
