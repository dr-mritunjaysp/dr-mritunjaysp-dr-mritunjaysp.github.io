"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { Demo, Status } from "../ui";

/* ---------- Do you need a blockchain? ---------- */

const STEPS: { q: string; yes: string; no: string }[] = [
  { q: "Do you need to store shared data over time?", yes: "1", no: "You do not need a database, and so no blockchain either." },
  { q: "Do several parties write to it?", yes: "2", no: "Use an ordinary database. One writer needs no agreement." },
  { q: "Is there one party that everyone trusts and that is always online?", yes: "Use an ordinary database run by that party.", no: "3" },
  { q: "Are all writers known by name?", yes: "4", no: "A public blockchain fits, such as Ethereum or a rollup on it." },
  { q: "Must outsiders be able to check the data?", yes: "A consortium blockchain that the public can read fits.", no: "A private or consortium blockchain fits, such as Hyperledger Fabric. Also ask if a shared database with signatures is enough." },
];

export function ChooseDemo() {
  const [path, setPath] = useState<("yes" | "no")[]>([]);
  let at = 0;
  let result = "";
  const seen: { q: string; answer: string }[] = [];
  for (const answer of path) {
    seen.push({ q: STEPS[at].q, answer });
    const next = STEPS[at][answer];
    if (next.length === 1) at = Number(next);
    else result = next;
  }
  return (
    <Demo title="Do you need a blockchain?" hint="Think of a project you have in mind and answer up to five questions. The order follows the paper by Wüst and Gervais, in shorter words." onReset={() => setPath([])}>
      <ol className="bc-choose">
        {seen.map((item) => <li key={item.q}><span>{item.q}</span><b>{item.answer === "yes" ? "Yes" : "No"}</b></li>)}
      </ol>
      <div aria-live="polite">
        {result ? (
          <p className="bc-answer">{result}</p>
        ) : (
          <>
            <p className="bc-question">{STEPS[at].q}</p>
            <div className="bc-buttons">
              <button type="button" className="bc-main" onClick={() => setPath([...path, "yes"])}>Yes</button>
              <button type="button" className="bc-main" onClick={() => setPath([...path, "no"])}>No</button>
            </div>
          </>
        )}
      </div>
      {path.length > 0 && <button type="button" className="bc-quiet" onClick={() => setPath(path.slice(0, -1))}>One step back</button>}
    </Demo>
  );
}

/* ---------- One question at the end of a lesson ---------- */

type Asked = { q: string; options: string[]; answer: number; why: string };

export function Ask({ question, onAnswer }: { question: Asked; onAnswer?: (right: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="bc-ask">
      <p className="bc-question">{question.q}</p>
      <div className="bc-options">
        {question.options.map((option, index) => (
          <button
            type="button"
            key={option}
            disabled={picked !== null}
            className={picked === null ? undefined : index === question.answer ? "is-right" : index === picked ? "is-wrong" : undefined}
            onClick={() => { setPicked(index); onAnswer?.(index === question.answer); }}
          >
            {option}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {picked !== null && (
          <p className="bc-why"><Status ok={picked === question.answer} yes="Right" no="Not quite" /> {question.why}</p>
        )}
      </div>
    </div>
  );
}

export function Quiz({ questions }: { questions: (Asked & { from: string; id: string })[] }) {
  const pick = () => {
    const list = [...questions];
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list.slice(0, 10);
  };
  const [set, setSet] = useState<typeof questions>([]);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const begin = () => { setSet(pick()); setAt(0); setAnswers([]); };
  const score = answers.filter(Boolean).length;
  const over = set.length > 0 && at >= set.length;
  return (
    <section className="bc-demo" aria-label="Quiz">
      {set.length === 0 && (
        <>
          <p>There are {questions.length} questions in all, so you can take the test more than once.</p>
          <button type="button" className="bc-main" onClick={begin}>Start the test</button>
        </>
      )}
      {set.length > 0 && !over && (
        <>
          <div className="bc-steps" role="img" aria-label={`Question ${at + 1} of ${set.length}`}>
            {set.map((_, index) => <i key={index} className={answers[index] === undefined ? (index === at ? "is-now" : undefined) : answers[index] ? "is-right" : "is-wrong"} />)}
          </div>
          <Ask key={set[at].id} question={set[at]} onAnswer={(right) => setAnswers([...answers, right])} />
          {answers.length > at && <button type="button" className="bc-main" onClick={() => setAt(at + 1)}>{at + 1 === set.length ? "See the result" : "Next question"}</button>}
        </>
      )}
      {over && (
        <>
          <p className="bc-score"><b>{score}</b> of {set.length} right</p>
          {score < set.length && (
            <>
              <p>Lessons to read again:</p>
              <ul>{set.filter((_, index) => !answers[index]).map((question) => <li key={question.id}><a href={`#${question.id}`}>{question.from}</a></li>)}</ul>
            </>
          )}
          <button type="button" className="bc-main" onClick={begin}>Take another test</button>
        </>
      )}
    </section>
  );
}

/* ---------- Glossary ---------- */

const WORDS: [string, string][] = [
  ["51% attack", "Rewriting recent blocks with more than half of the mining power."],
  ["Address", "A short name for an account, made from a public key."],
  ["Block", "A group of transactions with a header that links it to the block before."],
  ["Block height", "The number of a block, counted from the first one."],
  ["Bridge", "A system that carries coins or messages between chains."],
  ["Chaincode", "The word for a smart contract in Hyperledger Fabric."],
  ["Coinbase", "The first transaction of a block, which pays its maker."],
  ["Cold wallet", "Keys kept on a device that is not connected to the internet."],
  ["CometBFT", "The consensus engine of most Cosmos chains, formerly Tendermint."],
  ["Confirmation", "One more block on top of the block with your payment."],
  ["Consensus", "The way in which nodes agree on one history."],
  ["Cosmos SDK", "A kit of ready modules for building a blockchain of your own."],
  ["DAO", "An organisation whose rules and votes run in smart contracts."],
  ["dApp", "An application whose main logic is a smart contract."],
  ["Difficulty", "How hard it is to find a valid block."],
  ["Double spending", "Paying two people with the same coin."],
  ["EVM", "The Ethereum Virtual Machine, which runs contract bytecode."],
  ["Finality", "The point after which a block cannot be undone."],
  ["Fork", "A split of the chain, by chance or by a change of rules."],
  ["Gas", "The unit for the work a transaction needs."],
  ["Genesis block", "The first block of a chain."],
  ["Hash", "A fingerprint of fixed length made from any data."],
  ["HTLC", "A lock that opens with a secret or gives the coins back after a time."],
  ["IBC", "The protocol by which chains in Cosmos send each other coins and messages."],
  ["Invariant", "A statement that stays true whatever happens. Used to prove programs safe."],
  ["Layer 2", "A system that works on top of a main chain to make it faster."],
  ["Ledger", "A book of all entries, here kept by many computers."],
  ["Light client", "A program that keeps only headers and asks for proofs."],
  ["Mempool", "The waiting list of transactions that are not in a block yet."],
  ["Merkle root", "One hash that stands for all transactions of a block."],
  ["Miner", "A node that makes blocks by proof of work."],
  ["Node", "A computer that takes part in the network."],
  ["Nonce", "A number used once. Miners change it; accounts count with it."],
  ["Oracle", "A service that brings outside facts to a contract."],
  ["Private key", "The secret number that signs for an account."],
  ["Public key", "The open number that checks signatures."],
  ["Quorum", "The number of votes that is enough for a decision."],
  ["Relayer", "A messenger that carries packets and proofs between chains."],
  ["Rollup", "A layer 2 that posts batches of transactions to the main chain."],
  ["Seed phrase", "Words from which a wallet can make all its keys again."],
  ["Slashing", "Taking away the stake of a validator who cheats."],
  ["Smart contract", "A program stored and run on a blockchain."],
  ["Stablecoin", "A token meant to keep a fixed price, for example one dollar."],
  ["Staking", "Locking coins to take part in making blocks."],
  ["UTXO", "An unspent transaction output: one piece of money in Bitcoin."],
  ["Validator", "A node that proposes and votes on blocks in proof of stake."],
  ["Wallet", "A program or device that keeps keys and signs. The coins are on the chain."],
  ["Zero-knowledge proof", "A proof that shows a statement is true and nothing else."],
];

export function Glossary() {
  const [find, setFind] = useState("");
  const list = WORDS.filter(([word, meaning]) => `${word} ${meaning}`.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <div className="bc-glossary">
      <label className="bc-search">
        <Search size={17} aria-hidden="true" />
        <input value={find} onChange={(event) => setFind(event.target.value)} placeholder={`Search ${WORDS.length} words`} aria-label="Search the words" />
      </label>
      <dl>
        {list.map(([word, meaning]) => <div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}
      </dl>
      {list.length === 0 && <p>No word found. Try a shorter one.</p>}
    </div>
  );
}
