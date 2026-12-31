"use client";

import { Pickaxe, Square } from "lucide-react";
import { useMemo, useState } from "react";
import {
  addressOf, buildChain, editChain, followProof, hashBlock, makeKeys, meets, merkleLevels, merkleProof, sha256, sign, toBits, verify,
  GENESIS_PREV, type Block, type Keys,
} from "../crypto";
import { Choice, Demo, Hash, number, percent, Print, Stats, Status, useMiner } from "../ui";

/* ---------- Hash ---------- */

export function HashDemo() {
  const [first, setFirst] = useState("Blockchain at UPES Dehradun");
  const [second, setSecond] = useState("blockchain at UPES Dehradun");
  const a = sha256(first);
  const b = sha256(second);
  const bitsA = toBits(a);
  const bitsB = toBits(b);
  const changed = [...bitsA].filter((bit, index) => bit !== bitsB[index]).length;
  return (
    <Demo title="Two texts, two fingerprints" hint="Type in either box. The hash is worked out on your device at every key press. Change one letter and look at how many of the 256 bits flip.">
      <div className="bc-two">
        {([["Text A", first, setFirst, a], ["Text B", second, setSecond, b]] as const).map(([label, value, set, hash]) => (
          <div className="bc-stack" key={label}>
            <label className="bc-field">
              <span className="bc-label">{label}</span>
              <textarea rows={3} value={value} onChange={(event) => set(event.target.value)} />
            </label>
            <Hash label="SHA-256" value={hash} />
          </div>
        ))}
      </div>
      <div className="bc-bits" role="img" aria-label={`${changed} of 256 bits differ`}>
        {[...bitsA].map((bit, index) => (
          <i key={index} className={bit === bitsB[index] ? undefined : "is-on"} />
        ))}
      </div>
      <Stats
        items={[
          ["Bits that differ", `${changed} of 256`],
          ["Share", percent(changed / 256)],
          ["Verdict", first === second ? "Same text, same hash" : "Different text, unrelated hash"],
        ]}
      />
    </Demo>
  );
}

/* ---------- Keys and signatures ---------- */

const SAMPLE: Keys & { signature: string } = {
  secret: "596acda6cd12c2994a8a4ba4f122b60fecdd8408b68603a2b4c7fd745b505915",
  publicKey: "0469444874c1c3cff5ee8379fbea24a091198075fcca46196e0b5b3a0055ed6a6aa6d3df56c3188cbafa8c8fe941059974ef34fcf405a1f3cd151df113a11ea5a0",
  signature: "5c2786d7306cb6bf5cde5e2297321b2237600adc6e14251fc421e59719c0298d7d554cfe28410baf19ff9eb52c40e9e8a9ba27a1be84ab0c20a8a4b9ea5d1122",
};
const SAMPLE_MESSAGE = "Pay 5 coins to Bala";

export function KeysDemo() {
  const [keys, setKeys] = useState<Keys>(SAMPLE);
  const [message, setMessage] = useState(SAMPLE_MESSAGE);
  const [signature, setSignature] = useState(SAMPLE.signature);
  const [received, setReceived] = useState(SAMPLE_MESSAGE);
  const ok = useMemo(() => verify(received, signature, keys.publicKey), [received, signature, keys]);

  const signNow = () => {
    setSignature(sign(message, keys.secret));
    setReceived(message);
  };
  return (
    <Demo
      title="Sign a payment, then try to forge it"
      hint="Asha signs with a private key. Anyone can check with the public key. Sign the message, then change the amount in the copy that Bala received."
      onReset={() => {
        setKeys(SAMPLE);
        setMessage(SAMPLE_MESSAGE);
        setSignature(SAMPLE.signature);
        setReceived(SAMPLE_MESSAGE);
      }}
    >
      <div className="bc-two">
        <div className="bc-panel">
          <h4>Asha, the sender</h4>
          <div className="bc-hash">
            <span className="bc-label">Private key, kept secret</span>
            <div><code>{keys.secret}</code></div>
          </div>
          <label className="bc-field">
            <span className="bc-label">Message</span>
            <input value={message} onChange={(event) => setMessage(event.target.value)} />
          </label>
          <div className="bc-buttons">
            <button type="button" className="bc-main" onClick={signNow}>Sign and send</button>
            <button
              type="button"
              onClick={() => {
                const next = makeKeys();
                setKeys(next);
                setSignature(sign(message, next.secret));
                setReceived(message);
              }}
            >
              New key pair
            </button>
          </div>
        </div>
        <div className="bc-panel">
          <h4>Bala, the receiver</h4>
          <Hash label="Asha's public key" value={keys.publicKey} />
          <label className="bc-field">
            <span className="bc-label">Message as received. Try to change it</span>
            <input value={received} onChange={(event) => setReceived(event.target.value)} />
          </label>
          <label className="bc-field">
            <span className="bc-label">Signature, 128 digits</span>
            <textarea rows={3} className="bc-mono" spellCheck={false} value={signature} onChange={(event) => setSignature(event.target.value.trim())} />
          </label>
          <div aria-live="polite">
            <Status ok={ok} yes="Valid: signed by Asha, not changed" no="Rejected: not what Asha signed" />
          </div>
        </div>
      </div>
      <p className="bc-note">
        Asha&rsquo;s classroom address, a short name made from the public key: <code>{addressOf(keys.publicKey)}</code>. The keys here are real secp256k1 keys, the same curve that
        Bitcoin and Ethereum use, but this page is for learning. Never send money to a key made here.
      </p>
    </Demo>
  );
}

/* ---------- Merkle tree ---------- */

const LEAVES = ["Asha pays Bala 5", "Bala pays Chitra 2", "Chitra pays Dev 1", "Dev pays Asha 3"];

export function MerkleDemo() {
  const [items, setItems] = useState(LEAVES);
  const [chosen, setChosen] = useState(1);
  const levels = useMemo(() => merkleLevels(items), [items]);
  const original = useMemo(() => merkleLevels(LEAVES).at(-1)![0], []);
  const root = levels[levels.length - 1][0];
  const proof = merkleProof(levels, chosen);
  const X = [50, 150, 250, 350];
  const at = (level: number, index: number) => (level === 0 ? X[index] : level === 1 ? 100 + index * 200 : 200);
  const Y = [196, 116, 36];
  const onPath = (level: number, index: number) => chosen >> level === index;
  const inProof = (level: number, index: number) => level < 2 && ((chosen >> level) ^ 1) === index;
  return (
    <Demo title="Build a Merkle tree and prove one payment" hint="Edit any payment and watch the change climb to the root. Pick a payment to see the few hashes that prove it is in the block." onReset={() => setItems(LEAVES)}>
      <svg className="bc-svg bc-merkle" viewBox="0 0 400 236" role="img" aria-label={`Merkle tree of four payments. Payment ${chosen + 1} is proved with two sibling hashes.`}>
        {levels.slice(0, -1).map((level, depth) =>
          level.map((_, index) => (
            <path
              key={`${depth}-${index}`}
              className={onPath(depth, index) ? "is-path" : inProof(depth, index) ? "is-proof" : undefined}
              d={`M${at(depth, index)} ${Y[depth] - 18}V${Y[depth] - 40}H${at(depth + 1, index >> 1)}V${Y[depth + 1] + 18}`}
            />
          )),
        )}
        {levels.map((level, depth) =>
          level.map((hash, index) => (
            <g key={`${depth}-${index}`} className={onPath(depth, index) ? "is-path" : inProof(depth, index) ? "is-proof" : undefined} transform={`translate(${at(depth, index) - 43} ${Y[depth] - 18})`}>
              <rect width={86} height={36} rx={7} />
              <text x={43} y={15} textAnchor="middle">{hash.slice(0, 8)}</text>
              <text x={43} y={29} textAnchor="middle" className="is-small">{depth === 2 ? "Merkle root" : depth === 0 ? `payment ${index + 1}` : `hash ${index + 1}`}</text>
            </g>
          )),
        )}
      </svg>
      <p className="bc-key">
        <span><i className="is-path" /> The chosen payment and what is worked out from it</span>
        <span><i className="is-proof" /> The proof: hashes someone sends you</span>
      </p>
      <div className="bc-leaves">
        {items.map((item, index) => (
          <div key={index}>
            <input aria-label={`Payment ${index + 1}`} value={item} onChange={(event) => setItems(items.map((text, place) => (place === index ? event.target.value : text)))} />
            <button type="button" aria-pressed={chosen === index} onClick={() => setChosen(index)}>Prove {index + 1}</button>
          </div>
        ))}
      </div>
      <Hash label="Root stored in the block header" value={root} />
      <div className="bc-verdict" aria-live="polite">
        <Status ok={followProof(items[chosen], proof) === root} yes={`Payment ${chosen + 1} proved with ${proof.length} hashes`} no="Proof failed" />
        <Status ok={root === original} yes="Root is the original one" no="Root changed: some payment was edited" />
      </div>
    </Demo>
  );
}

/* ---------- One block ---------- */

const DIFFICULTY: [number, string][] = [[1, "1 zero"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]];

export function BlockDemo() {
  const start: Block = { n: 1, nonce: 0, data: "Asha pays Bala 5 coins", prev: GENESIS_PREV };
  const [block, setBlock] = useState(start);
  const [zeros, setZeros] = useState(4);
  const [last, setLast] = useState<{ tries: number; ms: number } | null>(null);
  const miner = useMiner();
  const hash = hashBlock(block);
  const ok = meets(hash, zeros);
  const change = (part: Partial<Block>) => {
    miner.stop();
    setLast(null);
    setBlock({ ...block, ...part });
  };
  return (
    <Demo
      title="Mine one block"
      hint="A block is accepted only when its hash starts with enough zeros. Press Mine and your device will try one nonce after another until it finds such a hash. Then change the data."
      onReset={() => {
        miner.stop();
        setBlock(start);
        setLast(null);
      }}
    >
      <Choice label="Zeros needed at the start" value={zeros} options={DIFFICULTY} onChange={(value) => { miner.stop(); setLast(null); setZeros(value); }} />
      <div className={`bc-block ${ok ? "is-ok" : "is-bad"}`}>
        <div className="bc-block-head">
          <b>Block {block.n}</b>
          <Status ok={ok} yes="Accepted" no="Not mined" />
        </div>
        <label className="bc-field">
          <span className="bc-label">Nonce</span>
          <input className="bc-mono" inputMode="numeric" value={block.nonce} onChange={(event) => change({ nonce: Number(event.target.value.replace(/\D/g, "").slice(0, 12)) })} />
        </label>
        <label className="bc-field">
          <span className="bc-label">Data</span>
          <textarea rows={3} value={block.data} onChange={(event) => change({ data: event.target.value })} />
        </label>
        <Hash label="Hash of this block" value={hash} />
        <div className="bc-buttons">
          {miner.state ? (
            <button type="button" className="bc-main" onClick={miner.stop}><Square size={15} aria-hidden="true" /> Stop</button>
          ) : (
            <button type="button" className="bc-main" onClick={() => miner.mine("one", block, zeros, (mined, tries, ms) => { setBlock(mined); setLast({ tries, ms }); })}>
              <Pickaxe size={16} aria-hidden="true" /> Mine
            </button>
          )}
          <span className="bc-live" aria-live="off">{miner.state ? `${number(miner.state.tries)} tries so far` : ""}</span>
        </div>
      </div>
      <Stats
        items={[
          ["Average tries needed", number(16 ** zeros)],
          ["Your last search", last ? `${number(last.tries)} tries` : "Not run yet"],
          ["Time taken", last ? `${number(last.ms / 1000, 2)} s` : "Not run yet"],
        ]}
      />
    </Demo>
  );
}

/* ---------- Chain ---------- */

const ZEROS = 3;
const NOTES = ["Genesis: the first block", "Asha pays Bala 5", "Bala pays Chitra 2", "Chitra pays Dev 1", "Dev pays Asha 3"];

const chainOk = (chain: Block[]) => {
  let good = true;
  return chain.map((block) => (good = good && meets(hashBlock(block), ZEROS)));
};

function BlockCard({ block, ok, busy, onData, onMine, children }: { block: Block; ok: boolean; busy: boolean; onData?: (data: string) => void; onMine: () => void; children?: React.ReactNode }) {
  const mined = meets(hashBlock(block), ZEROS);
  return (
    <li className={`bc-block is-linked ${ok ? "is-ok" : "is-bad"}`}>
      <div className="bc-block-head">
        <b>Block {block.n}</b>
        <Status ok={ok} yes="Valid" no="Broken" />
      </div>
      <Hash label="Previous hash" value={block.prev} short />
      {children ?? (
        <label className="bc-field">
          <span className="bc-label">Data</span>
          <textarea rows={2} value={block.data} onChange={(event) => onData?.(event.target.value)} />
        </label>
      )}
      <div className="bc-row">
        <span className="bc-label">Nonce <code>{number(block.nonce)}</code></span>
        <button type="button" onClick={onMine} disabled={busy || mined}>
          <Pickaxe size={14} aria-hidden="true" /> {busy ? "Mining" : "Mine"}
        </button>
      </div>
      <Hash label="Hash of this block" value={hashBlock(block)} short />
    </li>
  );
}

export function ChainDemo() {
  const first = useMemo(() => buildChain(NOTES, ZEROS), []);
  const [chain, setChain] = useState(first);
  const miner = useMiner();
  const good = chainOk(chain);
  const broken = good.filter((ok) => !ok).length;
  const repair = (from: Block[]) => {
    const index = chainOk(from).indexOf(false);
    if (index < 0) return;
    miner.mine(String(index), from[index], ZEROS, (mined) => {
      const next = editChain(from, index, mined);
      setChain(next);
      repair(next);
    });
  };
  return (
    <Demo
      title="Break the chain, then repair it"
      hint="Every block stores the hash of the block before it. The small coloured bars are drawn from the hash, so matching bars mean a matching link. Change the data in block 2 and see what happens to blocks 3, 4 and 5."
      onReset={() => { miner.stop(); setChain(first); }}
    >
      <ol className="bc-chain">
        {chain.map((block, index) => (
          <BlockCard
            key={block.n}
            block={block}
            ok={good[index]}
            busy={miner.state?.id === String(index)}
            onData={(data) => { miner.stop(); setChain(editChain(chain, index, { data })); }}
            onMine={() => miner.mine(String(index), block, ZEROS, (mined) => setChain((now) => editChain(now, index, mined)))}
          />
        ))}
      </ol>
      <div className="bc-verdict" aria-live="polite">
        <Status ok={broken === 0} yes="All five blocks are valid" no={`${broken} ${broken === 1 ? "block" : "blocks"} broken`} />
        <button type="button" className="bc-main" disabled={broken === 0 || miner.state !== null} onClick={() => repair(chain)}>
          Mine every broken block
        </button>
      </div>
    </Demo>
  );
}

/* ---------- Copies held by different people ---------- */

const PEERS = ["Dehradun", "Pilani", "Kanpur"];
const majorityOf = (tips: string[]) => tips.find((tip) => tips.filter((other) => other === tip).length >= 2);

export function PeersDemo() {
  const first = useMemo(() => buildChain(NOTES.slice(0, 3), ZEROS), []);
  const [peers, setPeers] = useState(() => PEERS.map(() => first));
  const miner = useMiner();
  const tips = peers.map((chain) => hashBlock(chain[chain.length - 1]));
  const agreed = majorityOf(tips);
  const setPeer = (peer: number, update: (chain: Block[]) => Block[]) => setPeers((now) => now.map((chain, index) => (index === peer ? update(chain) : chain)));
  return (
    <Demo
      title="Three copies of one ledger"
      hint="Change a payment in one city and mine its blocks again. That copy becomes valid by itself, but its last hash no longer matches the other two, so the network does not accept it."
      onReset={() => { miner.stop(); setPeers(PEERS.map(() => first)); }}
    >
      {peers.map((chain, peer) => {
        const good = chainOk(chain);
        const whole = good.every(Boolean);
        const same = tips[peer] === agreed;
        return (
          <section className="bc-peer" key={PEERS[peer]} aria-label={`Copy in ${PEERS[peer]}`}>
            <header>
              <h4>{PEERS[peer]}</h4>
              <span className="bc-tip"><Print hash={tips[peer]} /> last hash {tips[peer].slice(0, 9)}</span>
              <Status ok={whole && same} yes="Agrees with the network" no={!whole ? "Chain is broken" : agreed ? "Valid alone, but outvoted" : "No majority"} />
            </header>
            <ol className="bc-chain">
              {chain.map((block, index) => (
                <BlockCard
                  key={block.n}
                  block={block}
                  ok={good[index]}
                  busy={miner.state?.id === `${peer}-${index}`}
                  onData={(data) => { miner.stop(); setPeer(peer, (now) => editChain(now, index, { data })); }}
                  onMine={() => miner.mine(`${peer}-${index}`, block, ZEROS, (mined) => setPeer(peer, (now) => editChain(now, index, mined)))}
                />
              ))}
            </ol>
          </section>
        );
      })}
      <div className="bc-buttons">
        <button type="button" className="bc-main" disabled={!agreed || tips.every((tip) => tip === agreed)} onClick={() => { miner.stop(); setPeers(peers.map(() => peers[tips.indexOf(agreed as string)])); }}>
          Copy the majority chain to everyone
        </button>
      </div>
      <p className="bc-note">Counting copies is a simple picture for three friends. In an open network anyone could run a thousand copies, so real chains count work or stake instead. Lessons 11 and 13 show how.</p>
    </Demo>
  );
}

/* ---------- Coins ---------- */

type Pay = { from: string; to: string; coins: number };
const MINT = "New coins";
const PAYMENTS: Pay[][] = [
  [{ from: MINT, to: "Asha", coins: 50 }],
  [{ from: MINT, to: "Bala", coins: 50 }, { from: "Asha", to: "Chitra", coins: 20 }, { from: "Asha", to: "Dev", coins: 10 }],
  [{ from: MINT, to: "Chitra", coins: 50 }, { from: "Chitra", to: "Bala", coins: 35 }, { from: "Dev", to: "Asha", coins: 4 }],
];
const asData = (list: Pay[]) => list.map((pay) => `${pay.from}>${pay.to}:${pay.coins}`).join(";");

export function CoinsDemo() {
  const first = useMemo(() => buildChain(PAYMENTS.map(asData), ZEROS), []);
  const [chain, setChain] = useState(first);
  const [payments, setPayments] = useState(PAYMENTS);
  const miner = useMiner();
  const good = chainOk(chain);

  const balance: Record<string, number> = { Asha: 0, Bala: 0, Chitra: 0, Dev: 0 };
  const problems: string[] = [];
  const bad = new Set<string>();
  payments.forEach((list, index) =>
    list.forEach((pay, place) => {
      if (pay.from === MINT) {
        if (pay.coins > 50) {
          problems.push(`Block ${index + 1} creates ${pay.coins} coins, but the rule allows 50.`);
          bad.add(`${index}-${place}`);
        }
      } else {
        if (pay.coins > balance[pay.from]) {
          problems.push(`Block ${index + 1}: ${pay.from} has ${balance[pay.from]} coins and tries to pay ${pay.coins}.`);
          bad.add(`${index}-${place}`);
        }
        balance[pay.from] -= pay.coins;
      }
      balance[pay.to] += pay.coins;
    }),
  );
  const edit = (index: number, place: number, coins: number) => {
    miner.stop();
    const next = payments.map((list, block) => (block === index ? list.map((pay, row) => (row === place ? { ...pay, coins } : pay)) : list));
    setPayments(next);
    setChain(editChain(chain, index, { data: asData(next[index]) }));
  };
  return (
    <Demo
      title="Coins are just entries that everyone checks"
      hint="Each block starts by creating 50 new coins for its miner. No balance is stored anywhere in it: balances come from adding up all payments. Make Asha pay 60 in block 2, mine the blocks again, and see why mining alone is not enough."
      onReset={() => { miner.stop(); setPayments(PAYMENTS); setChain(first); }}
    >
      <ol className="bc-chain">
        {chain.map((block, index) => (
          <BlockCard
            key={block.n}
            block={block}
            ok={good[index]}
            busy={miner.state?.id === String(index)}
            onMine={() => miner.mine(String(index), block, ZEROS, (mined) => setChain((now) => editChain(now, index, mined)))}
          >
            <ul className="bc-pays">
              {payments[index].map((pay, place) => (
                <li key={place} className={pay.from === MINT ? "is-mint" : undefined}>
                  <span>{pay.from} to {pay.to}</span>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={pay.coins}
                    aria-label={`Coins, ${pay.from} to ${pay.to}, block ${index + 1}`}
                    aria-invalid={bad.has(`${index}-${place}`)}
                    onChange={(event) => edit(index, place, Math.min(9999, Math.max(0, Math.floor(Number(event.target.value) || 0))))}
                  />
                </li>
              ))}
            </ul>
          </BlockCard>
        ))}
      </ol>
      <Stats items={Object.entries(balance).map(([name, coins]) => [name, <span key={name} className={coins < 0 ? "is-wrong" : undefined}>{number(coins)} coins</span>])} />
      <div className="bc-verdict" aria-live="polite">
        <Status ok={good.every(Boolean)} yes="All hashes are valid" no="Hashes are broken: mine again" />
        <Status ok={problems.length === 0} yes="All payments follow the rules" no={problems[0] ?? ""} />
      </div>
    </Demo>
  );
}
