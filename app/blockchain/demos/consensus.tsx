"use client";

import { Pause, Play, Radio, Zap } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { attackChance, attackRace, gossip, pbft, pickWeighted, retarget, seeded, type Net } from "../models";
import { Choice, Demo, Log, number, percent, SERIES, Slider, Stats, Status, useBeat, useClock } from "../ui";

/* ---------- Gossip ---------- */

/** Nodes on a loose grid; each joins its nearest neighbours, plus a few long links. */
const NET: Net = (() => {
  const random = seeded(11);
  const nodes = Array.from({ length: 20 }, (_, i) => ({
    x: Math.round(38 + (i % 5) * 81 + (random() - 0.5) * 40),
    y: Math.round(34 + Math.floor(i / 5) * 66 + (random() - 0.5) * 32),
  }));
  const links = new Map<string, { a: number; b: number; ms: number }>();
  const join = (a: number, b: number) => {
    const [low, high] = a < b ? [a, b] : [b, a];
    const far = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
    links.set(`${low}-${high}`, { a: low, b: high, ms: Math.round(30 + far * 1.1) });
  };
  nodes.forEach((node, a) => {
    nodes
      .map((other, b) => ({ b, far: Math.hypot(node.x - other.x, node.y - other.y) }))
      .filter(({ b }) => b !== a)
      .sort((left, right) => left.far - right.far)
      .slice(0, 3)
      .forEach(({ b }) => join(a, b));
  });
  [[0, 11], [4, 12], [7, 18], [9, 17], [2, 8]].forEach(([a, b]) => join(a, b));
  return { nodes, links: [...links.values()] };
})();

export function GossipDemo() {
  const [mode, setMode] = useState<"send" | "switch">("send");
  const [from, setFrom] = useState(0);
  const [offline, setOffline] = useState<Set<number>>(new Set());
  const { at, via } = useMemo(() => gossip(NET, from, offline), [from, offline]);
  const last = Math.max(0, ...at.filter((time) => time < Infinity));
  const clock = useClock(last + 60, 0.16);
  const heard = at.filter((time) => time <= clock.time).length;
  const online = NET.nodes.length - offline.size;
  const press = (node: number) => {
    if (mode === "switch") {
      const next = new Set(offline);
      if (!next.delete(node)) next.add(node);
      setOffline(next);
      clock.clear();
      return;
    }
    if (offline.has(node)) return;
    setFrom(node);
    clock.play();
  };
  return (
    <Demo title="Watch a payment spread" hint="Press any computer to send a payment from it. Each one tells its neighbours, and they tell theirs. Then switch some computers off and send again." onReset={() => { setOffline(new Set()); setMode("send"); clock.clear(); }}>
      <Choice label="A press on a computer will" value={mode} options={[["send", "Send a payment"], ["switch", "Switch it off or on"]]} onChange={setMode} />
      <svg className="bc-svg bc-net" viewBox="0 0 400 270">
        {NET.links.map(({ a, b }) => (
          <line
            key={`${a}-${b}`}
            x1={NET.nodes[a].x} y1={NET.nodes[a].y} x2={NET.nodes[b].x} y2={NET.nodes[b].y}
            className={offline.has(a) || offline.has(b) ? "is-off" : (via[a] === b && clock.time >= at[a]) || (via[b] === a && clock.time >= at[b]) ? "is-used" : undefined}
          />
        ))}
        {via.map((parent, node) => {
          if (parent < 0 || clock.time < at[parent] || clock.time > at[node]) return null;
          const part = (clock.time - at[parent]) / (at[node] - at[parent]);
          const [a, b] = [NET.nodes[parent], NET.nodes[node]];
          return <circle key={node} className="bc-packet" r={4.5} cx={a.x + (b.x - a.x) * part} cy={a.y + (b.y - a.y) * part} />;
        })}
        {NET.nodes.map((node, index) => {
          const state = offline.has(index) ? "is-off" : clock.time >= at[index] ? "has-it" : "";
          return (
            <g
              key={index}
              className={`bc-node ${state}${index === from && clock.time >= 0 ? " is-first" : ""}`}
              transform={`translate(${node.x} ${node.y})`}
              role="button"
              tabIndex={0}
              aria-label={`Computer ${index + 1}${offline.has(index) ? ", switched off" : state ? ", has the payment" : ""}`}
              onClick={() => press(index)}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); press(index); } }}
            >
              <circle className="bc-hit" r={20} />
              <circle r={12} />
              <text y={4} textAnchor="middle">{index + 1}</text>
            </g>
          );
        })}
      </svg>
      <div className="bc-buttons">
        <button type="button" className="bc-main" disabled={offline.has(from)} onClick={clock.play}><Radio size={16} aria-hidden="true" /> Send from computer {from + 1}</button>
      </div>
      <Stats
        items={[
          ["Heard it", `${Math.max(0, heard)} of ${online} online`],
          ["Simulated time", clock.time < 0 ? "Not started" : `${number(Math.min(clock.time, last))} ms`],
          ["Cut off", `${online - at.filter((time) => time < Infinity).length} computers`],
        ]}
      />
    </Demo>
  );
}

/* ---------- Mining race ---------- */

const MINERS = ["Asha", "Bala", "Chitra", "Dev"];
const POWER = [40, 30, 20, 10];

export function MiningRace() {
  const [power, setPower] = useState(POWER);
  const [wins, setWins] = useState<number[]>([]);
  const [running, setRunning] = useState(false);
  const total = power.reduce((sum, value) => sum + value, 0);
  const find = (count: number) => setWins((now) => [...now, ...Array.from({ length: count }, () => pickWeighted(power, Math.random))]);
  useBeat(running && total > 0, 420, () => find(1));
  const counts = MINERS.map((_, miner) => wins.filter((win) => win === miner).length);
  const setOne = (miner: number, value: number) => {
    setPower(power.map((old, index) => (index === miner ? value : old)));
    setWins([]);
  };
  return (
    <Demo title="Who finds the next block?" hint="Mining is a lottery, and hash power is the number of tickets. Start the race, or run 500 blocks at once, and compare the blocks won with the power." onReset={() => { setPower(POWER); setWins([]); setRunning(false); }}>
      <div className="bc-two">
        <div className="bc-stack">
          {MINERS.map((name, miner) => (
            <Slider key={name} dot={SERIES[miner]} label={`${name}'s hash power`} min={0} max={100} value={power[miner]} show={total ? percent(power[miner] / total, 0) : "0%"} onChange={(value) => setOne(miner, value)} />
          ))}
          <div className="bc-buttons">
            <button type="button" className="bc-main" disabled={!total} onClick={() => setRunning(!running)}>
              {running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {running ? "Pause" : "Start mining"}
            </button>
            <button type="button" disabled={!total} onClick={() => find(500)}>Run 500 blocks</button>
          </div>
        </div>
        <div className="bc-stack">
          <span className="bc-label">Share of blocks won. The line marks the share of hash power</span>
          <div className="bc-bars">
            {MINERS.map((name, miner) => {
              const share = wins.length ? counts[miner] / wins.length : 0;
              return (
                <div key={name}>
                  <span>{name}</span>
                  <div><i style={{ width: `${share * 100}%`, background: SERIES[miner] }} /><em style={{ left: `${total ? (power[miner] / total) * 100 : 0}%` }} /></div>
                  <b>{wins.length ? percent(share) : "0%"}</b>
                </div>
              );
            })}
          </div>
          <span className="bc-label">Latest blocks, {number(wins.length)} mined</span>
          <ol className="bc-latest">
            {wins.slice(-14).map((win, index, list) => (
              <li key={wins.length - list.length + index} style={{ background: SERIES[win] }} title={MINERS[win]}>{MINERS[win][0]}</li>
            ))}
          </ol>
        </div>
      </div>
    </Demo>
  );
}

/* ---------- Difficulty ---------- */

export function RetargetDemo() {
  const [factor, setFactor] = useState(4);
  const epochs = retarget(Array.from({ length: 10 }, (_, index) => (index < 3 ? 100 : 100 * factor)));
  const top = Math.max(14, ...epochs.map((epoch) => epoch.minutes)) * 1.12;
  const y = (minutes: number) => 176 - (minutes / top) * 150;
  return (
    <Demo title="Difficulty keeps the rhythm" hint="At period 4 the hash power of the whole network suddenly changes. Move the slider and see how the average time per block returns to 10 minutes.">
      <Slider label="Hash power from period 4 onwards" min={0.1} max={8} step={0.1} value={factor} show={`${number(factor, 1)} times`} onChange={setFactor} />
      <svg className="bc-svg bc-plot" viewBox="0 0 400 214" role="img" aria-label="Average minutes per block in ten difficulty periods">
        <line className="bc-target" x1={34} x2={392} y1={y(10)} y2={y(10)} />
        <text x={392} y={y(10) - 5} textAnchor="end" className="is-small">target, 10 min</text>
        <line className="bc-axis" x1={34} x2={392} y1={176} y2={176} />
        {epochs.map((epoch, index) => (
          <g key={index} data-tip={`${number(epoch.minutes, 1)} min per block|Period ${index + 1}, difficulty ${number(epoch.difficulty)}`}>
            <rect className="bc-hit" x={36 + index * 36} y={20} width={34} height={156} />
            <rect className="bc-bar" x={41 + index * 36} width={24} y={y(epoch.minutes)} height={Math.max(1, 176 - y(epoch.minutes))} rx={3} />
            <text x={53 + index * 36} y={190} textAnchor="middle" className="is-small">{index + 1}</text>
          </g>
        ))}
        <text x={213} y={208} textAnchor="middle" className="is-small">Difficulty period</text>
        {(top > 40 ? [0, 10, Math.round(top / 1.12)] : [0, 10]).map((tick) => (
          <text key={tick} x={29} y={y(tick) + 4} textAnchor="end" className="is-small">{tick}</text>
        ))}
      </svg>
      <Stats
        items={[
          ["Period 4", `${number(epochs[3].minutes, 1)} min per block`],
          ["Period 5", `${number(epochs[4].minutes, 1)} min per block`],
          ["Difficulty after change", `${number(epochs[9].difficulty / 100, 2)} times the old one`],
        ]}
      />
      <p className="bc-note">Bitcoin adjusts once every 2,016 blocks, about two weeks, and by at most 4 times in one step. The same limit is used here.</p>
    </Demo>
  );
}

/* ---------- 51% attack ---------- */

export function AttackDemo() {
  const [share, setShare] = useState(30);
  const [wait, setWait] = useState(4);
  const [race, setRace] = useState<{ steps: { honest: number; attacker: number }[]; won: boolean } | null>(null);
  const [shown, setShown] = useState(0);
  const [many, setMany] = useState<{ wins: number; runs: number } | null>(null);
  const q = share / 100;
  const chance = attackChance(q, wait);
  const running = race !== null && shown < race.steps.length - 1;
  useBeat(running, 110, () => setShown((now) => now + 1));
  const clear = () => { setRace(null); setShown(0); setMany(null); };
  const now = race ? race.steps[Math.min(shown, race.steps.length - 1)] : { honest: 0, attacker: 0 };
  const longest = Math.max(now.honest, now.attacker);
  const from = Math.max(0, longest - 14);
  const line = (length: number, tone: string, y: number) =>
    Array.from({ length: Math.max(0, length - from) }, (_, index) => (
      <g key={index} className={tone} transform={`translate(${82 + index * 22} ${y})`}>
        {(index > 0 || from > 0) && <line x1={-6} x2={0} y1={8} y2={8} />}
        <rect width={16} height={16} rx={4} />
      </g>
    ));
  const zs = Array.from({ length: 11 }, (_, z) => z);
  return (
    <Demo
      title="Race against the honest chain"
      hint="A thief pays you, then secretly mines another chain without that payment. If the secret chain catches up after you hand over the goods, your payment disappears. Choose the thief's hash power and how many blocks you wait."
      onReset={() => { setShare(30); setWait(4); clear(); }}
    >
      <div className="bc-two">
        <Slider label="Attacker's share of hash power" min={1} max={60} value={share} show={`${share}%`} onChange={(value) => { setShare(value); clear(); }} />
        <Slider label="Blocks you wait (confirmations)" min={1} max={10} value={wait} onChange={(value) => { setWait(value); clear(); }} />
      </div>
      <svg className="bc-svg bc-race" viewBox="0 0 400 104" role="img" aria-label={`Honest chain ${now.honest} blocks, attacker ${now.attacker} blocks`}>
        <text x={4} y={33}>Honest</text>
        <text x={4} y={77}>Attacker</text>
        {line(now.honest, "is-honest", 20)}
        {line(now.attacker, "is-attacker", 64)}
        {wait >= from && wait - from <= 14 && (
          <g className="bc-wait">
            <line x1={79 + (wait - from) * 22} x2={79 + (wait - from) * 22} y1={12} y2={92} />
            <text x={79 + (wait - from) * 22} y={102} textAnchor="middle" className="is-small">goods handed over</text>
          </g>
        )}
      </svg>
      <div className="bc-buttons">
        <button type="button" className="bc-main" disabled={running} onClick={() => { setRace(attackRace(q, wait, Math.random, 14)); setShown(0); }}><Play size={16} aria-hidden="true" /> Run one race</button>
        <button type="button" onClick={() => { let wins = 0; for (let i = 0; i < 5000; i += 1) if (attackRace(q, wait, Math.random).won) wins += 1; setMany({ wins, runs: 5000 }); }}><Zap size={15} aria-hidden="true" /> Run 5,000 races</button>
        <span className="bc-live" aria-live="polite">
          {race && !running ? (race.won ? "The attacker caught up. The payment is undone." : "The attacker fell 14 blocks behind and gave up.") : ""}
        </span>
      </div>
      <Stats
        items={[
          ["Chance by formula", percent(chance, 2)],
          ["Measured in races", many ? percent(many.wins / many.runs, 2) : "Not run yet"],
          ["Your payment", chance < 0.001 ? "Very safe" : chance < 0.05 ? "Fairly safe" : "Not safe"],
        ]}
      />
      <figure className="bc-mini">
        <svg className="bc-svg bc-plot" viewBox="0 0 400 190" role="img" aria-label="Chance of a successful attack for 0 to 10 confirmations">
          <line className="bc-axis" x1={40} x2={392} y1={150} y2={150} />
          {[0, 0.5, 1].map((tick) => (
            <g key={tick}>
              {tick > 0 && <line className="bc-grid" x1={40} x2={392} y1={150 - tick * 130} y2={150 - tick * 130} />}
              <text x={34} y={154 - tick * 130} textAnchor="end" className="is-small">{tick * 100}%</text>
            </g>
          ))}
          <polyline className="bc-line" points={zs.map((z) => `${50 + z * 33},${150 - attackChance(q, z) * 130}`).join(" ")} />
          {zs.map((z) => (
            <g key={z} data-tip={`${percent(attackChance(q, z), 2)}|After ${z} confirmations`}>
              <circle className="bc-hit" cx={50 + z * 33} cy={150 - attackChance(q, z) * 130} r={14} />
              <circle className={z === wait ? "bc-point is-now" : "bc-point"} cx={50 + z * 33} cy={150 - attackChance(q, z) * 130} r={z === wait ? 6 : 4} />
              <text x={50 + z * 33} y={166} textAnchor="middle" className="is-small">{z}</text>
            </g>
          ))}
          <text x={216} y={184} textAnchor="middle" className="is-small">Confirmations you wait for</text>
        </svg>
        <figcaption>Chance that the attack works at {share}% of the hash power. From 50% the attacker always wins in the end.</figcaption>
      </figure>
    </Demo>
  );
}

/* ---------- Proof of stake ---------- */

type Mood = "honest" | "offline" | "cheat";
type Validator = { name: string; stake: number; mood: Mood; slashed: boolean };
const VALIDATORS: Validator[] = [
  { name: "Asha", stake: 32, mood: "honest", slashed: false },
  { name: "Bala", stake: 64, mood: "honest", slashed: false },
  { name: "Chitra", stake: 96, mood: "honest", slashed: false },
  { name: "Dev", stake: 32, mood: "honest", slashed: false },
  { name: "Esha", stake: 48, mood: "honest", slashed: false },
];

export function StakeDemo() {
  const [validators, setValidators] = useState(VALIDATORS);
  const [slot, setSlot] = useState<{ n: number; proposer: number; votes: boolean[]; ok: boolean; missed: boolean } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const count = useRef(0);
  const active = validators.filter((validator) => !validator.slashed);
  const total = active.reduce((sum, validator) => sum + validator.stake, 0);

  const next = () => {
    const n = (count.current += 1);
    const proposer = pickWeighted(validators.map((v) => (v.slashed ? 0 : v.stake)), Math.random);
    if (proposer < 0) { setRunning(false); return; }
    const lead = validators[proposer];
    const lines: string[] = [];
    const missed = lead.mood === "offline";
    const votes = validators.map((v) => !missed && !v.slashed && v.mood === "honest");
    const share = validators.reduce((sum, v, index) => sum + (votes[index] ? v.stake : 0), 0) / total;
    const ok = !missed && share >= 2 / 3;
    if (missed) lines.push(`Slot ${n}: ${lead.name} was chosen but is offline. No block this time.`);
    else lines.push(`Slot ${n}: ${lead.name} proposed a block. Votes from ${percent(share, 0)} of the stake. ${ok ? "Accepted." : "Below two thirds, so not final."}`);
    const after = validators.map((v) => {
      if (v.slashed) return v;
      if (v.mood === "cheat") {
        lines.unshift(`Slot ${n}: ${v.name} voted for two different blocks. The two signatures prove it. Stake cut and removed.`);
        return { ...v, stake: Math.floor(v.stake / 2), slashed: true };
      }
      return v;
    });
    setValidators(after);
    setSlot({ n, proposer, votes, ok, missed });
    setLog((old) => [...lines, ...old].slice(0, 6));
  };
  useBeat(running, 1300, next);
  const voted = slot ? validators.reduce((sum, v, index) => sum + (slot.votes[index] ? v.stake : 0), 0) : 0;
  return (
    <Demo
      title="Run a proof of stake network"
      hint="A proposer is drawn by lot in each slot; more stake means more chances. The others vote. Make one validator cheat, or take Bala and Chitra offline together, and see what happens."
      onReset={() => { setValidators(VALIDATORS); setSlot(null); setLog([]); setRunning(false); count.current = 0; }}
    >
      <ul className="bc-validators">
        {validators.map((v, index) => (
          <li key={v.name} className={`${v.slashed ? "is-out" : ""}${slot?.proposer === index ? " is-lead" : ""}${slot?.votes[index] ? " has-voted" : ""}`}>
            <div>
              <b>{v.name}</b>
              <span>{v.slashed ? "Removed" : slot?.proposer === index ? (slot.missed ? "Missed the turn" : "Proposer") : slot?.votes[index] ? "Voted" : "Waiting"}</span>
            </div>
            <div className="bc-meter"><i style={{ width: `${(v.stake / 96) * 100}%` }} /></div>
            <span className="bc-stake">{v.stake} coins staked</span>
            <select aria-label={`Behaviour of ${v.name}`} value={v.mood} disabled={v.slashed} onChange={(event) => setValidators(validators.map((old, place) => (place === index ? { ...old, mood: event.target.value as Mood } : old)))}>
              <option value="honest">Honest</option>
              <option value="offline">Offline</option>
              <option value="cheat">Votes twice</option>
            </select>
          </li>
        ))}
      </ul>
      <div className="bc-vote" role="img" aria-label={`${total ? percent(voted / total, 0) : "0%"} of the stake voted`}>
        <i style={{ width: `${total ? Math.min(100, (voted / total) * 100) : 0}%` }} />
        <em />
        <span>two thirds of the stake</span>
      </div>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={next} disabled={running || !total}>Next slot</button>
        <button type="button" onClick={() => setRunning(!running)} disabled={!total}>{running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />} {running ? "Pause" : "Run by itself"}</button>
        {slot && <Status ok={slot.ok} yes={`Slot ${slot.n} accepted`} no={slot.missed ? `Slot ${slot.n} missed` : `Slot ${slot.n} not final`} />}
      </div>
      <Log lines={log} empty="Press Next slot to begin." />
      <p className="bc-note">This is a small model. Ethereum uses slots of 12 seconds, groups 32 slots into an epoch, counts votes over epochs, and cuts more when many validators cheat together.</p>
    </Demo>
  );
}

/* ---------- PBFT ---------- */

const PHASES = ["Request", "Pre-prepare", "Prepare", "Commit", "Reply"];

export function PbftDemo() {
  const [n, setN] = useState(4);
  const [silent, setSilent] = useState<Set<number>>(new Set([3]));
  const [view, setView] = useState(0);
  const clock = useClock(5, 0.0011);
  const { f, quorum, primary, honest, primaryOk, decided } = pbft(n, silent, view);
  const gap = 210 / n;
  const y = (row: number) => 40 + row * gap; // row 0 is the client
  const x = (phase: number) => 78 + phase * 62;
  const arrows: { phase: number; a: number; b: number }[] = [];
  arrows.push({ phase: 0, a: 0, b: primary + 1 });
  if (primaryOk) {
    const all = Array.from({ length: n }, (_, i) => i);
    const live = all.filter((i) => !silent.has(i));
    all.forEach((b) => b !== primary && arrows.push({ phase: 1, a: primary + 1, b: b + 1 }));
    live.forEach((a) => a !== primary && all.forEach((b) => a !== b && arrows.push({ phase: 2, a: a + 1, b: b + 1 })));
    if (honest >= quorum) {
      live.forEach((a) => all.forEach((b) => a !== b && arrows.push({ phase: 3, a: a + 1, b: b + 1 })));
      live.forEach((a) => arrows.push({ phase: 4, a: a + 1, b: 0 }));
    }
  }
  const time = clock.time < 0 ? 5 : clock.time;
  const done = clock.time < 0 || clock.time >= 5;
  const toggle = (node: number) => {
    const next = new Set(silent);
    if (!next.delete(node)) next.add(node);
    setSilent(next);
    clock.play();
  };
  return (
    <Demo
      title="Agreement with faulty members"
      hint="Every line is a message. Press a node's name to make it silent or bring it back, then watch if the others can still agree. Make the leader silent too, and change the leader."
      onReset={() => { setN(4); setSilent(new Set([3])); setView(0); clock.clear(); }}
    >
      <Choice label="Number of nodes" value={n} options={[[4, "4 nodes"], [7, "7 nodes"], [10, "10 nodes"]]} onChange={(value) => { setN(value); setView(0); setSilent(new Set([value - 1])); clock.clear(); }} />
      <svg className="bc-svg bc-pbft" viewBox="0 0 400 270" role="img" aria-label={`Message pattern for ${n} nodes with ${silent.size} silent`}>
        {PHASES.map((phase, index) => (
          <g key={phase} className={time > index ? "is-on" : undefined}>
            <line x1={x(index)} x2={x(index)} y1={26} y2={258} className="bc-phase" />
            <text x={x(index) + 31} y={16} textAnchor="middle" className="is-small">{phase}</text>
          </g>
        ))}
        {Array.from({ length: n + 1 }, (_, row) => (
          <line key={row} x1={78} x2={388} y1={y(row)} y2={y(row)} className={row > 0 && silent.has(row - 1) ? "bc-lane is-off" : "bc-lane"} />
        ))}
        {arrows.map(({ phase, a, b }) => {
          const part = Math.min(1, Math.max(0, time - phase));
          if (part <= 0) return null;
          const [x1, y1, y2] = [x(phase), y(a), y(b)];
          const [cx, cy] = [x1 + 60 * part, y1 + (y2 - y1) * part];
          return (
            <g key={`${phase}-${a}-${b}`} className={`bc-msg is-${phase}`}>
              <line x1={x1} y1={y1} x2={cx} y2={cy} />
              <circle cx={cx} cy={cy} r={part < 1 ? 3 : 1.8} />
            </g>
          );
        })}
        <text x={2} y={y(0) + 4}>Client</text>
        {Array.from({ length: n }, (_, node) => (
          <g
            key={node}
            className={`bc-replica${silent.has(node) ? " is-off" : ""}`}
            role="button"
            tabIndex={0}
            aria-pressed={silent.has(node)}
            aria-label={`Node ${node + 1}${node === primary ? ", leader" : ""}, ${silent.has(node) ? "silent" : "working"}`}
            onClick={() => toggle(node)}
            onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(node); } }}
          >
            <rect x={0} y={y(node + 1) - Math.min(11, gap / 2 - 1)} width={72} height={Math.min(22, gap - 2)} rx={5} />
            <text x={36} y={y(node + 1) + 4} textAnchor="middle" className="is-small">{node === primary ? "Leader " : "Node "}{node + 1}</text>
          </g>
        ))}
      </svg>
      <div className="bc-buttons">
        <button type="button" className="bc-main" onClick={clock.play}><Play size={16} aria-hidden="true" /> Play the messages</button>
        {!primaryOk && <button type="button" onClick={() => { let next = view + 1; while (silent.has(next % n) && next < view + n) next += 1; setView(next); clock.play(); }}>Change the leader</button>}
        {done && <Status ok={decided} yes="Agreed: the request is final" no={primaryOk ? "No agreement: too many are silent" : "Leader is silent: change the leader"} />}
      </div>
      <Stats items={[["Nodes, n", n], ["Faults allowed, f", f], ["Silent now", silent.size], ["Votes needed", `${quorum} of ${n}`]]} />
    </Demo>
  );
}
