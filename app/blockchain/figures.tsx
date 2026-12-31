"use client";

import { useState } from "react";
import { buildChain, hashBlock, mineNow, type Block } from "./crypto";
import { Figure, Print, useBeat } from "./ui";

/* Every drawing is made for this course. Width is 400 units, so words stay readable on a phone. */

function Box({ x, y, w, h = 36, title, sub, tone }: { x: number; y: number; w: number; h?: number; title: string; sub?: string; tone?: string }) {
  return (
    <g className={`bc-box ${tone ? `is-${tone}` : ""}`} transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={8} />
      <text x={w / 2} y={h / 2 + (sub ? -2 : 4.5)} textAnchor="middle">{title}</text>
      {sub && <text x={w / 2} y={h / 2 + 13} textAnchor="middle" className="is-small">{sub}</text>}
    </g>
  );
}

function Wire({ d, dashed }: { d: string; dashed?: boolean }) {
  return <path className={`bc-wire${dashed ? " is-dashed" : ""}`} d={d} />;
}

/** A dot that travels along a path for ever. */
function Go({ d, time = 2.4, wait = 0, tone, r = 4 }: { d: string; time?: number; wait?: number; tone?: string; r?: number }) {
  return <circle className={`bc-go ${tone ? `is-${tone}` : ""}`} r={r} style={{ offsetPath: `path("${d}")`, animationDuration: `${time}s`, animationDelay: `${wait}s` }} />;
}

/* ---------- The chain that grows while you read ---------- */

const NEWS = ["Asha pays Bala 5", "Sensor 14: 27.4 °C", "Land record 118 signed", "Vote box 7 sealed", "Truck 9 reached Pune", "Bala pays Dev 2", "Exam paper hash stored", "Battery sold: 4 kWh", "Degree 2031 issued", "Dev pays Asha 1"];
const FIRST = buildChain(NEWS.slice(0, 5), 2);

export function GrowingChain() {
  const [chain, setChain] = useState<Block[]>(FIRST);
  const [on, setOn] = useState(true);
  useBeat(on, 3200, () => {
    if (document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setChain((old) => {
      const last = old[old.length - 1];
      return [...old, mineNow({ n: last.n + 1, nonce: 0, data: NEWS[last.n % NEWS.length], prev: hashBlock(last) }, 2)].slice(-6);
    });
  });
  return (
    <div className="bc-grow">
      <ol aria-label="A small chain that adds a block every few seconds">
        {chain.map((block) => (
          <li key={block.n}>
            <span className="bc-in"><Print hash={block.prev} /></span>
            <b>Block {block.n}</b>
            <span>{block.data}</span>
            <code>{hashBlock(block).slice(0, 10)}</code>
            <span className="bc-out"><Print hash={hashBlock(block)} /></span>
          </li>
        ))}
      </ol>
      <p>
        This chain is being mined on your device. The bars at the top of each block repeat the bars at the bottom of the block before it: that is the link.{" "}
        <button type="button" className="bc-quiet" onClick={() => setOn(!on)}>{on ? "Pause" : "Continue"}</button>
      </p>
    </div>
  );
}

/* ---------- Lesson figures ---------- */

export function TrustFigure() {
  const ring = Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * 2 * Math.PI - Math.PI / 2), Math.sin((i / 6) * 2 * Math.PI - Math.PI / 2)]);
  const left = ring.map(([x, y]) => [96 + x * 68, 104 + y * 68]);
  const right = ring.map(([x, y]) => [304 + x * 68, 104 + y * 68]);
  return (
    <Figure caption="Left: one office keeps the ledger, and everybody must trust it. Right: every member keeps the same ledger and checks each new entry.">
      <svg className="bc-svg" viewBox="0 0 400 226" role="img" aria-label="A central ledger compared with a shared ledger">
        {left.map(([x, y], i) => <Wire key={i} d={`M${x} ${y}L96 104`} />)}
        {left.map(([x, y], i) => <Go key={i} d={`M${x} ${y}L96 104`} time={2.6} wait={i * 0.42} />)}
        {right.map(([x, y], i) => right.slice(i + 1).map(([x2, y2], j) => <Wire key={`${i}${j}`} d={`M${x} ${y}L${x2} ${y2}`} />))}
        {right.map(([x, y], i) => { const [x2, y2] = right[(i + 2) % 6]; return <Go key={i} d={`M${x} ${y}L${x2} ${y2}`} time={2.6} wait={i * 0.42} />; })}
        <Ledger x={96} y={104} big />
        {left.map(([x, y], i) => <circle key={i} className="bc-person" cx={x} cy={y} r={11} />)}
        {right.map(([x, y], i) => <Ledger key={i} x={x} y={y} />)}
        <text x={96} y={212} textAnchor="middle">One keeper</text>
        <text x={304} y={212} textAnchor="middle">Everyone keeps a copy</text>
      </svg>
    </Figure>
  );
}

function Ledger({ x, y, big }: { x: number; y: number; big?: boolean }) {
  const s = big ? 1.5 : 1;
  return (
    <g className="bc-ledger" transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-12} y={-15} width={24} height={30} rx={3.5} />
      <path d="M-7 -7H7M-7 -1H7M-7 5H3" />
    </g>
  );
}

export function LayersFigure() {
  const layers = [
    ["Application", "Wallets, voting, supply chains, exchanges", "Lessons 17, 25"],
    ["Contract", "Programs that run on every node", "Lessons 15, 16"],
    ["Consensus", "How strangers agree on the next block", "Lessons 11 to 14"],
    ["Network", "How blocks and payments spread", "Lesson 10"],
    ["Data", "Blocks, hashes, signatures, Merkle trees", "Lessons 2 to 9"],
  ];
  return (
    <Figure caption="A blockchain is a stack of simpler ideas. This course climbs it from the bottom.">
      <ol className="bc-layers">
        {layers.map(([name, what, where], index) => (
          <li key={name} style={{ "--i": layers.length - index } as React.CSSProperties}><b>{name}</b><span>{what}</span><small>{where}</small></li>
        ))}
      </ol>
    </Figure>
  );
}

export function TimelineFigure() {
  const events = [
    ["1979", "Ralph Merkle describes the hash tree"],
    ["1982", "The Byzantine generals problem is stated"],
    ["1991", "Haber and Stornetta link time stamps with hashes"],
    ["1997", "Hashcash uses computing work to stop spam"],
    ["2008", "The Bitcoin paper appears on 31 October"],
    ["2009", "The first Bitcoin block is mined on 3 January"],
    ["2015", "Ethereum starts and runs smart contracts"],
    ["2017", "Hyperledger Fabric 1.0 for companies"],
    ["2022", "Ethereum moves from proof of work to proof of stake"],
    ["2024", "Blob space makes rollups cheap on Ethereum; NIST publishes the first post-quantum standards"],
    ["2025", "Ethereum's Fusaka upgrade lets nodes check blob data by sampling"],
  ];
  return (
    <Figure caption="Bitcoin joined ideas that were already known. That is why each of them gets its own lesson here.">
      <ol className="bc-time">
        {events.map(([year, what]) => <li key={year}><b>{year}</b><span>{what}</span></li>)}
      </ol>
    </Figure>
  );
}

export function HashFigure() {
  return (
    <Figure caption="Inside SHA-256. The text is cut into pieces of 512 bits. Each piece is mixed into a running state of 256 bits in 64 rounds. The last state is the hash.">
      <svg className="bc-svg" viewBox="0 0 400 236" role="img" aria-label="Text is cut into pieces and mixed into a state of 256 bits, piece after piece">
        <Box x={20} y={8} w={360} h={32} title="Your text, any length, plus padding" />
        {[0, 1, 2].map((i) => {
          const x = 92 + i * 108;
          return (
            <g key={i}>
              <Wire d={`M${x} 40V66`} /><Wire d={`M${x} 96V130`} />
              <Go d={`M${x} 40V130`} time={2.4} wait={i * 0.8} />
              <Box x={x - 44} y={66} w={88} h={30} title={`Piece ${i + 1}`} />
              <g className="bc-mix" transform={`translate(${x} 156)`}>
                <circle r={26} />
                <path style={{ animationDelay: `${i * -0.7}s` }} d="M0 -17A17 17 0 1 1 -15 -8M-15 -8l-3 -8M-15 -8l8 -2" />
              </g>
              <Wire d={i === 0 ? "M22 156H66" : `M${x - 82} 156H${x - 26}`} />
            </g>
          );
        })}
        <Wire d="M334 156H376V200" />
        <Go d="M22 156H376V200" time={3.4} tone="warm" />
        <text x={4} y={146} className="is-small">start value</text>
        <Box x={100} y={200} w={296} h={32} title="Hash: 256 bits, always the same length" tone="main" />
      </svg>
    </Figure>
  );
}

export function SignFigure() {
  return (
    <Figure caption="The private key makes the signature. The public key only checks it, so it can be given to everybody.">
      <svg className="bc-svg" viewBox="0 0 400 222" role="img" aria-label="Signing with the private key and checking with the public key">
        <Box x={8} y={10} w={112} title="Message" />
        <Box x={8} y={76} w={112} title="Private key" sub="secret" tone="warm" h={44} />
        <Wire d="M120 28H158V60" /><Wire d="M120 98H158V84" />
        <Box x={136} y={54} w={76} h={36} title="Sign" tone="main" />
        <Wire d="M212 72H292" />
        <Go d="M212 72H292" time={1.8} />
        <Box x={292} y={52} w={100} h={40} title="Signature" />
        <Wire d="M342 92V150" />
        <Go d="M342 92V150" time={1.8} wait={0.9} />
        <Box x={292} y={150} w={100} h={36} title="Check" tone="main" />
        <Wire d="M64 120V168H136" dashed />
        <Box x={136} y={148} w={112} h={42} title="Public key" sub="for everyone" tone="good" />
        <Wire d="M248 168H292" />
        <text x={342} y={208} textAnchor="middle" className="is-small">valid, or not</text>
        <text x={14} y={186} className="is-small">easy this way,</text>
        <text x={14} y={201} className="is-small">impossible to</text>
        <text x={14} y={216} className="is-small">go back</text>
      </svg>
    </Figure>
  );
}

export function BlockFigure() {
  const fields = [["Previous hash", "link to the block before"], ["Merkle root", "one hash for all payments"], ["Time", "when it was made"], ["Difficulty target", "how small the hash must be"], ["Nonce", "the number miners change"]];
  return (
    <Figure caption="A block has a small header and a long body. Only the header is hashed during mining. The Merkle root ties the body to it, so nothing in the body can change unseen.">
      <svg className="bc-svg" viewBox="0 0 400 316" role="img" aria-label="The parts of a block: header with five fields, and body with payments">
        <g className="bc-ghost"><rect x={-40} y={40} width={92} height={150} rx={10} /><text x={8} y={120} className="is-small">block</text><text x={8} y={134} className="is-small">before</text></g>
        <rect className="bc-frame" x={92} y={6} width={300} height={304} rx={12} />
        <text x={106} y={27}>Header, hashed when mining</text>
        {fields.map(([name, what], i) => (
          <g key={name} className={`bc-fieldbox${i === 4 ? " is-nonce" : ""}`} transform={`translate(104 ${36 + i * 32})`}>
            <rect width={276} height={27} rx={6} />
            <text x={9} y={18}>{name}</text>
            <text x={268} y={18} textAnchor="end" className="is-small">{what}</text>
          </g>
        ))}
        <Wire d="M104 50H52" /><Go d="M104 50H52" time={1.8} />
        <text x={106} y={218}>Body, the payments</text>
        {[0, 1, 2, 3].map((i) => <g key={i}><Wire d={`M${137 + i * 70} 262V244H242V232`} /><Box x={106 + i * 70} y={262} w={62} h={34} title={`Pay ${i + 1}`} /></g>)}
        <circle className="bc-point" cx={242} cy={230} r={4} />
        <Go d="M137 262V244H242V84" time={2.8} tone="warm" />
      </svg>
    </Figure>
  );
}

export function SupplyFigure() {
  const eras = Array.from({ length: 9 }, (_, i) => ({ year: 2009 + i * 4, reward: 50 / 2 ** i }));
  const made = (era: number) => 10.5 * (2 - 2 ** (1 - era));
  const x = (era: number) => 40 + era * 39;
  return (
    <Figure caption="New bitcoins per block are cut in half every 210,000 blocks, about four years. Bars: reward per block. Line: share of the 21 million coins that will exist by then. Both are worked out from the rule.">
      <svg className="bc-svg bc-plot" viewBox="0 0 400 232" role="img" aria-label="The Bitcoin reward halves from 50 and the total supply approaches 21 million">
        <text x={40} y={14} className="is-small">Reward per block, BTC</text>
        <line className="bc-axis" x1={36} x2={394} y1={116} y2={116} />
        {eras.map(({ year, reward }, i) => (
          <g key={year} data-tip={`${reward} BTC|per block from about ${year}`}>
            <rect className="bc-hit" x={x(i)} y={20} width={38} height={96} />
            <rect className="bc-bar" x={x(i) + 6} width={26} y={116 - (reward / 50) * 80} height={Math.max(1, (reward / 50) * 80)} rx={3} />
            {i < 5 && <text x={x(i) + 19} y={110 - (reward / 50) * 80} textAnchor="middle" className="is-small">{reward}</text>}
          </g>
        ))}
        <text x={40} y={138} className="is-small">Coins already made, share of 21 million</text>
        <line className="bc-axis" x1={36} x2={394} y1={212} y2={212} />
        <polyline className="bc-line" points={Array.from({ length: 10 }, (_, era) => `${x(era)},${212 - (made(era) / 21) * 62}`).join(" ")} />
        {[1, 2, 3, 4].map((era) => <text key={era} x={x(era) + 5} y={222 - (made(era) / 21) * 62} className="is-small">{Math.round((made(era) / 21) * 1000) / 10}%</text>)}
        {eras.map(({ year }, i) => <text key={year} x={x(i)} y={227} textAnchor="middle" className="is-small">{year}</text>)}
      </svg>
    </Figure>
  );
}

export function ForkFigure() {
  const block = (x: number, y: number, tone: string, wait: number, key: string) => (
    <g key={key} className={`bc-forkblock is-${tone}`} style={{ animationDelay: `${wait}s` }}><path d={`M${x - 14} ${y + 15}H${x}`} /><rect x={x} y={y} width={30} height={30} rx={7} /></g>
  );
  return (
    <Figure caption="Two miners find a block at almost the same time, so the chain forks for a moment. The next blocks decide: nodes follow the branch with more work, and payments in the lost block go back to the waiting list.">
      <svg className="bc-svg" viewBox="0 0 400 156" role="img" aria-label="A chain that forks and continues on the longer branch">
        {[0, 1, 2].map((i) => block(22 + i * 46, 62, "old", 0, `o${i}`))}
        <path className="bc-wire" d="M144 77C156 77 152 40 166 40M144 77C156 77 152 114 166 114" />
        {[0, 1, 2, 3, 4].map((i) => block(166 + i * 46, 25, "win", 0.8 + i * 0.9, `w${i}`))}
        {block(166, 99, "lose", 1, "l")}
        <text x={204} y={119} className="is-small">stale block, dropped</text>
        <text x={166} y={16} className="is-small">more work: everyone follows this one</text>
        <text x={22} y={114} className="is-small">common history</text>
      </svg>
    </Figure>
  );
}

export function FinalityFigure() {
  return (
    <Figure caption="Ethereum in outline. 32 slots of 12 seconds make an epoch. When two thirds of the stake vote for an epoch it is justified; when the next one is justified too, the earlier one is final. That takes about 13 minutes.">
      <svg className="bc-svg" viewBox="0 0 400 152" role="img" aria-label="Three epochs: final, justified and in progress">
        {["Final", "Justified", "Voting now"].map((state, epoch) => (
          <g key={state} transform={`translate(${6 + epoch * 132} 0)`} className={`bc-epoch is-${epoch}`}>
            <rect className="bc-frame" y={26} width={124} height={86} rx={9} />
            <text x={62} y={18} textAnchor="middle">Epoch {epoch + 1}</text>
            {Array.from({ length: 32 }, (_, slot) => (
              <rect key={slot} className="bc-slot" x={8 + (slot % 8) * 13.7} y={35 + Math.floor(slot / 8) * 18} width={11} height={14} rx={2.5} style={epoch === 2 ? { animationDelay: `${slot * 0.18}s` } : undefined} />
            ))}
            <text x={62} y={132} textAnchor="middle">{state}</text>
          </g>
        ))}
      </svg>
    </Figure>
  );
}

export function TrilemmaFigure() {
  return (
    <Figure caption="The scaling trilemma, a rule of thumb made popular by Vitalik Buterin: a simple chain finds it hard to have all three at once. Layer 2 systems try to escape by moving work off the main chain.">
      <svg className="bc-svg bc-tri" viewBox="0 0 400 232" role="img" aria-label="A triangle of decentralisation, security and scalability">
        <path className="bc-tri-area" d="M200 38L330 190H70Z" />
        <path className="bc-tri-line" d="M200 38L330 190H70Z" pathLength={300} />
        <Box x={126} y={6} w={148} h={34} title="Decentralisation" tone="main" />
        <Box x={10} y={188} w={110} h={34} title="Security" tone="good" />
        <Box x={280} y={188} w={110} h={34} title="Scalability" tone="warm" />
        <text x={74} y={108} textAnchor="middle" className="is-small">Bitcoin,</text><text x={74} y={122} textAnchor="middle" className="is-small">Ethereum base</text>
        <text x={330} y={108} textAnchor="middle" className="is-small">many small chains,</text><text x={330} y={122} textAnchor="middle" className="is-small">each easy to attack</text>
        <text x={200} y={208} textAnchor="middle" className="is-small">few, powerful nodes</text>
      </svg>
    </Figure>
  );
}

export function RollupFigure() {
  return (
    <Figure caption="A rollup runs many payments off the main chain and puts back one small batch with the data and a proof. Zero-knowledge rollups prove each batch. Optimistic rollups accept it unless somebody shows an error within a set time.">
      <svg className="bc-svg" viewBox="0 0 400 256" role="img" aria-label="Many payments enter a rollup and leave as one batch on the main chain">
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const d = `M${40 + i * 64} 34C${40 + i * 64} 66 200 60 200 92`;
          return <g key={i}><Wire d={d} /><Go d={d} time={1.7} wait={i * 0.28} r={3.5} /><circle className="bc-person" cx={40 + i * 64} cy={24} r={11} /></g>;
        })}
        <Box x={90} y={92} w={220} h={46} title="Rollup, layer 2" sub="orders and runs the payments" tone="main" />
        <Wire d="M200 138V190" /><Go d="M200 138V190" time={3.4} tone="warm" r={8} />
        <text x={214} y={160} className="is-small">one batch:</text><text x={214} y={174} className="is-small">short data and a proof</text>
        {[0, 1, 2, 3].map((i) => <Box key={i} x={20 + i * 94} y={190} w={78} h={34} title={i === 2 ? "Batch" : "Block"} tone={i === 2 ? "warm" : undefined} />)}
        {[0, 1, 2].map((i) => <Wire key={i} d={`M${98 + i * 94} 207H${114 + i * 94}`} />)}
        <text x={200} y={246} textAnchor="middle">Main chain, layer 1</text>
      </svg>
    </Figure>
  );
}

export function BridgeFigure() {
  return (
    <Figure caption="Passing a message between chains, in the way of the IBC protocol used by Cosmos. A relayer only carries it. Each chain runs a light client of the other one and checks a Merkle proof, so a dishonest relayer cannot invent anything.">
      <svg className="bc-svg" viewBox="0 0 400 214" role="img" aria-label="A relayer carries a packet and its proof from chain A to chain B, and an answer back">
        {[["Chain A", 6], ["Chain B", 270]].map(([name, x]) => (
          <g key={name} transform={`translate(${x} 22)`}>
            <rect className="bc-frame" width={124} height={158} rx={12} />
            <text x={62} y={24} textAnchor="middle">{name}</text>
            <Box x={12} y={38} w={100} h={42} title="Token app" sub={name === "Chain A" ? "locks coins" : "makes a claim"} />
            <Box x={12} y={98} w={100} h={46} title="Light client" sub={name === "Chain A" ? "of chain B" : "of chain A"} tone="good" />
          </g>
        ))}
        <Wire d="M118 80H282" /><Go d="M118 80H282" time={2.8} tone="warm" r={6} />
        <Wire d="M282 144H118" /><Go d="M282 144H118" time={2.8} wait={1.4} r={6} />
        <Box x={158} y={94} w={84} h={36} title="Relayer" tone="main" />
        <text x={200} y={70} textAnchor="middle" className="is-small">packet and proof</text>
        <text x={200} y={164} textAnchor="middle" className="is-small">receipt</text>
        <text x={200} y={206} textAnchor="middle" className="is-small">Trust is in the two chains, not in the relayer</text>
      </svg>
    </Figure>
  );
}

export function FabricFigure() {
  return (
    <Figure caption="Hyperledger Fabric runs first and orders later. The client collects signed results from the peers named in the policy, the ordering service puts transactions in order, and every peer checks them before saving.">
      <svg className="bc-svg" viewBox="0 0 400 268" role="img" aria-label="Client, endorsing peers, ordering service and committing peers in Hyperledger Fabric">
        <Box x={6} y={104} w={84} h={44} title="Client" sub="sends it" tone="main" />
        {["Org 1 peer", "Org 2 peer"].map((name, i) => (
          <g key={name}>
            <Box x={150} y={10 + i * 58} w={112} h={42} title={name} sub="runs and signs" tone="good" />
            <Wire d={`M60 104V${31 + i * 58}H150`} />
            <Go d={`M60 104V${31 + i * 58}H150`} time={2.2} wait={i * 0.3} />
          </g>
        ))}
        <text x={274} y={56} className="is-small">1 and 2: run,</text><text x={274} y={70} className="is-small">endorse, return</text>
        <Wire d="M90 136H150" /><Go d="M90 136H150" time={2.2} wait={1.1} tone="warm" />
        <Box x={150} y={128} w={112} h={44} title="Ordering" sub="puts in order" tone="warm" />
        <text x={274} y={148} className="is-small">3: make a block</text>
        {[0, 1, 2].map((i) => {
          const d = `M206 172V194H${72 + i * 128}V214`;
          return <g key={i}><Wire d={d} /><Go d={d} time={2.2} wait={1.6} tone="warm" /><Box x={14 + i * 128} y={214} w={116} h={44} title={`Peer ${i + 1}`} sub="checks, saves" /></g>;
        })}
        <text x={16} y={186} className="is-small">4: send to all peers</text>
      </svg>
    </Figure>
  );
}

export function QkdFigure() {
  return (
    <Figure caption="Quantum key distribution. Single photons carry the bits. Measuring one in the wrong base disturbs it, so listening leaves marks. An ordinary public channel is used to compare bases, never the bits.">
      <svg className="bc-svg" viewBox="0 0 400 170" role="img" aria-label="Asha sends photons to Bala through a quantum channel, and they compare bases on a public channel">
        <Box x={6} y={40} w={82} h={88} title="Asha" sub="sends" tone="main" />
        <Box x={312} y={40} w={82} h={88} title="Bala" sub="measures" tone="main" />
        <path className="bc-fibre" d="M88 66H312" />
        {[0, 45, 90, 135].map((angle, i) => (
          <g key={angle} className="bc-photon" style={{ animationDelay: `${i * 0.8}s` }}>
            <circle r={10} cx={100} cy={66} /><path d="M92.5 66H107.5" transform={`rotate(${angle} 100 66)`} />
          </g>
        ))}
        <text x={200} y={44} textAnchor="middle" className="is-small">quantum channel, one photon at a time</text>
        <Wire d="M88 108H312" dashed />
        <Go d="M88 108H312" time={2.6} /><Go d="M312 108H88" time={2.6} wait={1.3} tone="warm" />
        <text x={200} y={128} textAnchor="middle" className="is-small">public channel: bases only</text>
      </svg>
    </Figure>
  );
}

export function IotFigure() {
  const things = ["Vehicle", "Meter", "Sensor"];
  return (
    <Figure caption="A common pattern for machines. The large data stays in ordinary storage, and only its hash and signature go on the chain. Anyone can later hash the file again and see whether it was changed.">
      <svg className="bc-svg" viewBox="0 0 400 226" role="img" aria-label="Devices send data to a gateway, which stores the file and writes its hash on the chain">
        {things.map((name, i) => (
          <g key={name}><Box x={6} y={20 + i * 52} w={78} h={34} title={name} /><Wire d={`M84 ${37 + i * 52}C110 ${37 + i * 52} 108 89 134 89`} /><Go d={`M84 ${37 + i * 52}C110 ${37 + i * 52} 108 89 134 89`} time={1.8} wait={i * 0.5} /></g>
        ))}
        <Box x={134} y={64} w={86} h={50} title="Gateway" sub="checks, hashes" tone="main" />
        <Wire d="M177 64V37H270" /><Go d="M177 64V37H270" time={2.2} r={7} />
        <Box x={270} y={14} w={122} h={46} title="File storage" sub="full data" />
        <Wire d="M177 114V166H226" /><Go d="M177 114V166H226" time={2.2} wait={0.8} tone="warm" />
        {[0, 1, 2].map((i) => <Box key={i} x={226 + i * 58} y={148} w={48} h={36} title={i === 1 ? "hash" : "…"} tone={i === 1 ? "warm" : undefined} />)}
        <Wire d="M274 166H284" /><Wire d="M332 166H342" />
        <text x={308} y={206} textAnchor="middle" className="is-small">blockchain: hash, time, signature</text>
        <Wire d="M331 60V148" dashed />
        <text x={324} y={108} textAnchor="end" className="is-small">compare</text>
      </svg>
    </Figure>
  );
}


/* ---------- Adding points on the real curve ---------- */

export function CurveFigure() {
  const x = (value: number) => 150 + value * 58;
  const y = (value: number) => 150 - value * 20;
  const half = Array.from({ length: 111 }, (_, index) => -Math.cbrt(7) + (index / 110) ** 2 * 5.35);
  const arm = (sign: number) => half.map((value) => `${x(value).toFixed(1)},${y(sign * Math.sqrt(Math.max(0, value ** 3 + 7))).toFixed(1)}`);
  const P: [number, number] = [-1.8, Math.sqrt(7 - 5.832)];
  const Q: [number, number] = [0, Math.sqrt(7)];
  const slope = (Q[1] - P[1]) / (Q[0] - P[0]);
  const rx = slope * slope - P[0] - Q[0];
  const ry = Q[1] + slope * rx;
  const line = `M${x(-2.45)} ${y(Q[1] - 2.45 * slope)}L${x(3.4)} ${y(Q[1] + 3.4 * slope)}`;
  const drop = `M${x(rx)} ${y(ry)}L${x(rx)} ${y(-ry)}`;
  return (
    <Figure caption="Adding two points of y² = x³ + 7, drawn over the ordinary numbers. The line through P and Q meets the curve a third time. Its mirror image is P + Q.">
      <svg className="bc-svg" viewBox="0 0 400 300" role="img" aria-label="A line through P and Q meets the curve at a third point, which is mirrored to give P plus Q">
        <line className="bc-axis" x1={10} x2={390} y1={150} y2={150} />
        <polyline className="bc-curve" points={[...arm(1).reverse(), ...arm(-1)].join(" ")} />
        <Wire d={line} />
        <Wire d={drop} dashed />
        <Go d={`${line.replace(/L.*/, "")}L${x(rx)} ${y(ry)}L${x(rx)} ${y(-ry)}`} time={5} r={5} />
        <circle cx={x(P[0])} cy={y(P[1])} r={6} fill="var(--s1)" />
        <circle cx={x(Q[0])} cy={y(Q[1])} r={6} fill="var(--s3)" />
        <circle cx={x(rx)} cy={y(ry)} r={5} fill="none" stroke="var(--s2)" strokeWidth={2} />
        <circle cx={x(rx)} cy={y(-ry)} r={7} fill="var(--s2)" />
        <text x={x(P[0]) - 4} y={y(P[1]) - 14} textAnchor="middle">P</text>
        <text x={x(Q[0]) - 4} y={y(Q[1]) - 14} textAnchor="middle">Q</text>
        <text x={x(rx) + 14} y={y(ry) + 16}>third point</text>
        <text x={x(rx) + 14} y={y(-ry) + 2}>P + Q</text>
      </svg>
    </Figure>
  );
}

/* ---------- Cosmos ---------- */

export function CosmosMapFigure() {
  const zones: [string, string, number, number][] = [["Osmosis", "exchange", 62, 58], ["dYdX", "futures", 338, 58], ["Celestia", "data", 46, 172], ["Injective", "finance", 354, 172], ["Your chain", "your rules", 118, 262], ["Ethereum", "over IBC v2", 282, 262]];
  return (
    <Figure caption="Every chain has its own validators, coin and rules. IBC carries packets between any two of them. The Cosmos Hub is one chain among the others, not their master.">
      <svg className="bc-svg" viewBox="0 0 400 300" role="img" aria-label="The Cosmos Hub in the middle, connected with Osmosis, dYdX, Celestia, Injective, Ethereum and your own chain">
        <Wire d="M62 58L338 58" dashed />
        <Wire d="M46 172L62 58" dashed />
        <Wire d="M354 172L338 58" dashed />
        <Wire d="M118 262L46 172" dashed />
        {zones.map(([name, , x, y], index) => <g key={name}><Wire d={`M200 158L${x} ${y}`} /><Go d={index % 2 ? `M200 158L${x} ${y}` : `M${x} ${y}L200 158`} time={2.6} wait={index * 0.4} tone={index % 2 ? "warm" : undefined} /></g>)}
        <circle className="bc-hub" cx={200} cy={158} r={42} />
        <text x={200} y={155} textAnchor="middle">Cosmos</text>
        <text x={200} y={171} textAnchor="middle">Hub</text>
        {zones.map(([name, sub, x, y]) => <Box key={name} x={x - 43} y={y - 21} w={86} h={42} title={name} sub={sub} />)}
      </svg>
    </Figure>
  );
}

export function CosmosStackFigure() {
  return (
    <Figure caption="Inside one Cosmos chain. CometBFT puts the transactions in order and knows nothing about their meaning. The application, built from ready modules, gives them meaning. They talk through a small interface called ABCI.">
      <svg className="bc-svg" viewBox="0 0 400 274" role="img" aria-label="Three layers of a Cosmos chain: application modules, ABCI, and CometBFT with consensus and network">
        <rect className="bc-frame" x={14} y={10} width={372} height={104} rx={12} />
        <text x={28} y={31}>Application, built with the Cosmos SDK</text>
        {["bank", "staking", "gov", "ibc", "yours"].map((name, index) => <Box key={name} x={26 + index * 71} y={46} w={64} h={36} title={name} tone={name === "yours" ? "warm" : undefined} />)}
        <text x={200} y={102} textAnchor="middle" className="is-small">modules: change the state</text>
        <Wire d="M110 114L110 172" />
        <Wire d="M290 172L290 114" />
        <Go d="M110 172L110 114" time={1.8} />
        <Go d="M290 114L290 172" time={1.8} wait={0.9} tone="warm" />
        <text x={200} y={140} textAnchor="middle">ABCI</text>
        <text x={200} y={156} textAnchor="middle" className="is-small">block in, new state hash out</text>
        <rect className="bc-frame" x={14} y={172} width={372} height={90} rx={12} />
        <text x={28} y={193}>CometBFT</text>
        <Box x={26} y={206} w={168} h={42} title="Consensus" sub="propose, vote, commit" />
        <Box x={206} y={206} w={168} h={42} title="Network" sub="gossip of blocks and votes" />
      </svg>
    </Figure>
  );
}
