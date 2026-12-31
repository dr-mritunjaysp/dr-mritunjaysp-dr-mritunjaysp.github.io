"use client";

import type { ReactNode } from "react";
import { PYTHON } from "./code";
import { BlockDemo, ChainDemo, CoinsDemo, HashDemo, KeysDemo, MerkleDemo, PeersDemo } from "./demos/basics";
import { AttackDemo, GossipDemo, MiningRace, PbftDemo, RetargetDemo, StakeDemo } from "./demos/consensus";
import { AmmDemo, Bb84Demo, CaveDemo, ChannelDemo, EscrowDemo, FeeDemo, ReentrancyDemo, SchnorrDemo, SwapDemo, ThroughputDemo, UtxoDemo } from "./demos/apps";
import { CometDemo, IbcDemo } from "./demos/cosmos";
import { ChooseDemo, Glossary, Quiz } from "./demos/review";
import {
  BlockFigure, BridgeFigure, CosmosMapFigure, CosmosStackFigure, FabricFigure, FinalityFigure, ForkFigure, HashFigure, IotFigure, LayersFigure, QkdFigure, RollupFigure, SignFigure, SupplyFigure,
  TimelineFigure, TrilemmaFigure, TrustFigure,
} from "./figures";
import { Code, Figure, Flow, Table } from "./ui";

export type Paper = { title: string; venue: string; year: number; doi: string };
export type Question = { q: string; options: string[]; answer: number; why: string };
export type Lesson = { id: string; title: string; lead: string; demo?: string; body: (papers: Paper[]) => ReactNode; ask?: Question };
export type Part = { name: string; lessons: Lesson[] };

function Out({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
}

const parts: Part[] = [
  {
    name: "Foundations",
    lessons: [
      {
        id: "what-is-blockchain",
        title: "What is a blockchain?",
        lead: "A blockchain is a list of records that many people keep together, where old records cannot be changed without everyone noticing.",
        body: () => (
          <>
            <p>
              Think of a class that lends money to one another and writes every loan in one notebook. Whoever holds the notebook can tear out a page. Now give every student a notebook,
              read each new loan aloud, and let everyone write it down. To cheat, you would have to change most of the notebooks at the same moment.
            </p>
            <TrustFigure />
            <p>A blockchain does this with computers that do not know or trust each other. Three things make it work:</p>
            <ul>
              <li><strong>Links.</strong> Records are put in blocks, and each block holds the fingerprint of the one before it.</li>
              <li><strong>Signatures.</strong> Only the owner of a private key can spend from an account.</li>
              <li><strong>Consensus.</strong> A rule decides who adds the next block and which copy is right when copies differ.</li>
            </ul>
            <LayersFigure />
            <h3>Where the idea came from</h3>
            <TimelineFigure />
            <Table
              caption="A blockchain and an ordinary database"
              head={["", "Ordinary database", "Blockchain"]}
              rows={[
                ["Who can write", "The owner decides", "Anyone who follows the rules, or a named group"],
                ["Changing the past", "The owner can edit or delete", "Every later block would have to be made again"],
                ["Speed", "Thousands of writes a second or more", "Often far fewer, because everyone repeats the work"],
                ["If one computer fails", "Depends on backups", "The others carry on"],
                ["Best when", "One party is trusted by all", "Several parties share data and none is trusted by all"],
              ]}
            />
          </>
        ),
        ask: { q: "What makes an old record hard to change?", options: ["It is kept secret", "Later blocks depend on its hash", "It is stored on a fast server", "Only the owner has a copy"], answer: 1, why: "Each block holds the hash of the one before it. A change in an old block breaks every later link, in every copy." },
      },
      {
        id: "hashing",
        title: "Hashing",
        lead: "A hash function turns any text into a short fingerprint of fixed length. It is the most used tool in the whole subject.",
        demo: "Compare two hashes",
        body: () => (
          <>
            <HashDemo />
            <p>Bitcoin uses SHA-256, a public standard from NIST. Ethereum uses a relative called Keccak-256. A good hash function has these properties:</p>
            <Table
              head={["Property", "Meaning", "Why a blockchain needs it"]}
              rows={[
                ["Same in, same out", "Every computer gets the same hash", "Everyone can check everyone"],
                ["Fixed length", "One letter or one film: 256 bits", "Links stay small"],
                ["One way", "You cannot work back from hash to text", "Mining has no short cut"],
                ["Avalanche", "One changed bit flips about half of the hash", "Small edits are plain to see"],
                ["No collisions in practice", "Nobody can find two texts with one hash", "A hash can stand for a document"],
              ]}
            />
            <HashFigure />
            <p>
              How safe is 256 bits? To find a text for one given hash you would need about 2<sup>256</sup> tries. To find any two texts that collide you need about 2<sup>128</sup>, because of the
              birthday effect. Both are far out of reach. Older functions were not so lucky: a real collision for SHA-1 was shown in 2017.
            </p>
          </>
        ),
        ask: { q: "You change one letter of a long document. What happens to its SHA-256 hash?", options: ["One digit changes", "The hash gets longer", "About half of the 256 bits change", "Nothing, the document is almost the same"], answer: 2, why: "This is the avalanche effect. The new hash looks unrelated to the old one." },
      },
      {
        id: "keys-and-signatures",
        title: "Keys and signatures",
        lead: "A blockchain has no passwords and no help desk. A pair of keys decides who owns what.",
        demo: "Sign and forge",
        body: () => (
          <>
            <SignFigure />
            <p>
              Your <strong>private key</strong> is a very large random number. Your <strong>public key</strong> is worked out from it on an elliptic curve. Going forward takes a moment.
              Going back would take longer than the age of the universe on today&rsquo;s computers. Your <strong>address</strong> is a short form of the public key.
            </p>
            <KeysDemo />
            <h3>What a signature gives you</h3>
            <ul>
              <li><strong>Origin:</strong> it could only be made with this private key.</li>
              <li><strong>Integrity:</strong> it fits this message only. Change one digit and it fails.</li>
              <li><strong>No denial:</strong> the signer cannot later say that somebody else did it, unless the key was stolen.</li>
            </ul>
            <p>
              Most wallets make all keys from one <strong>seed phrase</strong> of 12 or 24 words. Whoever has the words has the coins. If you lose them, nobody can bring them back. Never type a
              seed phrase into a website, and keep it on paper, not in a photo.
            </p>
          </>
        ),
        ask: { q: "Bala wants to check a payment signed by Asha. What does he need?", options: ["Asha's private key", "Asha's public key", "His own private key", "Asha's seed phrase"], answer: 1, why: "The public key is enough to check. The private key is only for signing and must never be shared." },
      },
      {
        id: "merkle-trees",
        title: "Merkle trees",
        lead: "A block may hold thousands of payments. A Merkle tree sums them up in one hash and lets you prove any one of them with a few more.",
        demo: "Build a tree",
        body: () => (
          <>
            <p>Hash every payment. Join the hashes in pairs and hash each pair. Repeat until one hash is left. That last one is the <strong>Merkle root</strong>, and it goes into the block header.</p>
            <MerkleDemo />
            <h3>Why this saves so much</h3>
            <p>The proof needs one hash per level, and the number of levels grows very slowly:</p>
            <Table head={["Payments in the block", "Hashes in a proof", "Size of the proof"]} rows={[["4", "2", "64 bytes"], ["1,024", "10", "320 bytes"], ["1,048,576", "20", "640 bytes"]]} />
            <p>
              A phone can therefore keep only the block headers and ask any full node for a proof. This is called a light client. Bitcoin fills an odd level by pairing the last hash with itself, as
              this demo does. Ethereum uses a cousin, the Merkle Patricia trie, which can also look up accounts by address.
            </p>
          </>
        ),
        ask: { q: "A block has about one million payments. How many hashes prove that one of them is inside?", options: ["About 20", "About 1,000", "Half a million", "All of them"], answer: 0, why: "One hash per level is enough, and 2 to the power 20 is a little over one million." },
      },
    ],
  },
  {
    name: "Building the chain",
    lessons: [
      {
        id: "block",
        title: "A block and its mining",
        lead: "A block is a page of the ledger. Mining is the search for a number that gives the page a special hash.",
        demo: "Mine a block",
        body: () => (
          <>
            <BlockFigure />
            <p>
              The network demands a hash below a target, which in simple words means that it starts with many zeros. A hash cannot be steered, so the only way is to change the <strong>nonce</strong> and
              try again. Finding it is hard work. Checking it takes one hash.
            </p>
            <BlockDemo />
            <p>
              Each extra zero in this demo makes the search 16 times longer, because a hexadecimal digit has 16 values. Try 3 zeros, then 5. Real Bitcoin blocks need many more zeros, and so the work is done by
              special machines that do nothing else.
            </p>
          </>
        ),
        ask: { q: "Why do miners change the nonce again and again?", options: ["To hide the payments", "To make the block smaller", "To get a new hash each time, until one is below the target", "To sign the block"], answer: 2, why: "Nobody can predict the hash, so trying nonces is the only way to find a good one." },
      },
      {
        id: "chain",
        title: "Blocks in a chain",
        lead: "Put the hash of each block inside the next one, and the past becomes locked.",
        demo: "Break the chain",
        body: () => (
          <>
            <ChainDemo />
            <p>
              Look at what you just did. A change in block 2 gave it a new hash. Block 3 still pointed at the old one, so its own content changed, and so did its hash, and so on to the end. To hide an edit you must mine
              every later block again, faster than the rest of the world adds new ones.
            </p>
            <Flow steps={[{ title: "Edit", text: "One letter in an old block" }, { title: "New hash", text: "The block no longer meets the target" }, { title: "Broken link", text: "The next block points to a hash that is gone" }, { title: "Work again", text: "Every later block must be mined again" }]} />
            <p>This is why people say that a payment gets safer with every block on top of it. &ldquo;Immutable&rdquo; does not mean impossible to change. It means too costly to change.</p>
          </>
        ),
        ask: { q: "You edit block 100 in a chain of 150 blocks. Which blocks must be mined again?", options: ["Only block 100", "Blocks 1 to 100", "Blocks 100 to 150", "None"], answer: 2, why: "Block 100 gets a new hash, so block 101 changes, and so on to the end. Earlier blocks are not affected." },
      },
      {
        id: "many-copies",
        title: "Many copies",
        lead: "A cheat with a fast computer could mine the whole chain again. Other people's copies are what stops them.",
        demo: "Outvote a cheat",
        body: () => (
          <>
            <PeersDemo />
            <p>To compare two copies you do not have to read them. If the last hashes are equal, everything before them is equal too. That is the gift of the links.</p>
            <Table
              caption="Who is in the network"
              head={["Kind of node", "What it keeps", "What it does"]}
              rows={[
                ["Full node", "Every block, or the full current state", "Checks every rule by itself"],
                ["Archive node", "All blocks and every past state", "Answers questions about history"],
                ["Light client", "Block headers", "Asks others for proofs"],
                ["Miner or validator", "Same as a full node", "Also makes new blocks"],
              ]}
            />
          </>
        ),
        ask: { q: "Two computers have the same hash for block 5,000. What does that tell you?", options: ["Only block 5,000 is equal", "All blocks from the first to number 5,000 are equal", "They are owned by one person", "Nothing"], answer: 1, why: "Block 5,000 contains the hash of block 4,999, which contains the hash of 4,998, and so on." },
      },
      {
        id: "coins",
        title: "Coins",
        lead: "Replace the notes in the blocks with payments and you have money that needs no bank.",
        demo: "Follow the coins",
        body: () => (
          <>
            <CoinsDemo />
            <p>
              Two checks are needed. The hashes show that nothing was changed. The <strong>rules</strong> show that the payments were allowed: signed by the owner, not more than the balance, and not too many new coins. Every
              full node checks both, and throws away a block that breaks a rule, no matter how much work went into it.
            </p>
            <h3>Where new coins come from</h3>
            <p>
              The first payment of each block has no sender. It is called the <strong>coinbase</strong> and pays the miner. In Bitcoin it started at 50 coins and halves about every four years. Since April 2024 it has been 3.125.
              Miners also keep the fees.
            </p>
            <SupplyFigure />
          </>
        ),
        ask: { q: "A miner does all the work but gives themselves 100 coins where the rule allows 50. What happens?", options: ["The block is accepted because the work is valid", "Full nodes reject the block", "The difficulty rises", "Other miners share the extra coins"], answer: 1, why: "Work does not buy the right to break the rules. Every full node checks the reward." },
      },
      {
        id: "transactions",
        title: "Life of a transaction",
        lead: "What happens between pressing Send and seeing the payment confirmed.",
        demo: "Pay from a wallet",
        body: () => (
          <>
            <Flow
              steps={[
                { title: "Sign", text: "The wallet writes the payment and signs it" },
                { title: "Spread", text: "Nodes check it and pass it to their neighbours" },
                { title: "Wait", text: "It sits in the mempool, the list of waiting payments" },
                { title: "Enter a block", text: "A miner or validator picks it, often by its fee" },
                { title: "Settle", text: "Each block on top makes it safer" },
              ]}
            />
            <h3>Two ways to keep accounts</h3>
            <p>
              Ethereum keeps a balance per account, like a bank. Bitcoin keeps no balances at all. It keeps a set of <strong>unspent outputs</strong> (UTXO), like notes in a purse. Your balance is the sum of
              the notes that your keys can unlock.
            </p>
            <UtxoDemo />
            <Table
              head={["", "UTXO, as in Bitcoin", "Accounts, as in Ethereum"]}
              rows={[
                ["State", "A set of unspent pieces", "A table of balances"],
                ["Stops double spending by", "Each piece can be spent once", "A counter (nonce) in every account"],
                ["Good for", "Checking many payments side by side", "Smart contracts that keep data"],
                ["Privacy", "New address for every change output", "One address shows the whole history"],
              ]}
            />
          </>
        ),
        ask: { q: "Asha has one piece of 7 coins and pays 5. What does the transaction create, if we ignore the fee?", options: ["Only 5 for Bala", "5 for Bala and 2 as change for Asha", "7 for Bala", "A debt of 2"], answer: 1, why: "A piece is spent whole. What is left comes back to Asha as a new piece." },
      },
    ],
  },
  {
    name: "Agreement",
    lessons: [
      {
        id: "network",
        title: "The network",
        lead: "There is no central server. News travels from neighbour to neighbour, like gossip.",
        demo: "Spread a payment",
        body: () => (
          <>
            <GossipDemo />
            <p>
              Every node knows only a few others, yet a message reaches the whole network in seconds. Switching off some nodes does not stop it, because there are many paths. This is what people mean by
              &ldquo;no single point of failure&rdquo;.
            </p>
            <h3>When two blocks appear together</h3>
            <p>News needs time, so two miners may find a block before hearing of each other. For a moment there are two valid chains.</p>
            <ForkFigure />
            <p>This kind of fork heals itself. A <strong>soft fork</strong> or <strong>hard fork</strong> is something else: a change of the rules. After a hard fork, old software refuses the new blocks, so all must upgrade or the chain splits for good.</p>
          </>
        ),
        ask: { q: "Two valid blocks appear at the same height. What do Bitcoin nodes do?", options: ["Delete both", "Keep the one from the richer miner", "Follow the branch that gathers more work", "Ask a central server"], answer: 2, why: "The branch with the most total work wins. The payments of the other block return to the waiting list." },
      },
      {
        id: "proof-of-work",
        title: "Proof of work",
        lead: "Voting by computer would be easy to cheat, since anyone can start a thousand programs. Proof of work counts something that cannot be faked: energy.",
        demo: "Race to mine",
        body: () => (
          <>
            <Flow
              steps={[{ title: "Collect", text: "Take waiting payments" }, { title: "Build", text: "Make the header" }, { title: "Try", text: "Change the nonce and hash" }, { title: "Publish", text: "Send the block at once" }, { title: "Check", text: "Others need one hash" }]}
              loop="If another miner is first, everyone starts again on top of the new block."
            />
            <MiningRace />
            <p>In a short run luck rules. In a long run every miner gets a share close to their power. Small miners join <strong>pools</strong>, which pay small, steady amounts instead of rare, large ones.</p>
            <RetargetDemo />
            <h3>The price of this safety</h3>
            <p>Bitcoin has run this way since 2009, and rewriting its history would need enormous machines and power. The same fact is the main objection: the energy use is very high, and it does not make the network any faster.</p>
          </>
        ),
        ask: { q: "Many new miners join. What does the Bitcoin network do?", options: ["Makes blocks faster for ever", "Raises the difficulty so that blocks return to about 10 minutes", "Pays more coins per block", "Refuses the new miners"], answer: 1, why: "The difficulty is set again every 2,016 blocks from the time that the last ones took." },
      },
      {
        id: "attack-51",
        title: "Double spending and the 51% attack",
        lead: "The most famous attack on a blockchain, and why shops wait for confirmations.",
        demo: "Run the attack",
        body: () => (
          <>
            <Flow steps={[{ title: "Pay", text: "The thief pays a shop on the public chain" }, { title: "Hide", text: "And mines a secret chain where the coins go back to the thief" }, { title: "Receive", text: "The shop waits a few blocks and hands over the goods" }, { title: "Reveal", text: "If the secret chain has more work, it replaces the public one" }]} />
            <AttackDemo />
            <p>
              Below half of the power, the attacker&rsquo;s chance falls quickly with every block you wait. The custom of waiting for six blocks in Bitcoin, about an hour, comes from this kind of table in the 2008 paper. The formula used
              here is the exact version given by Meni Rosenfeld.
            </p>
            <h3>What the attacker still cannot do</h3>
            <p>Even with 99% of the power they cannot sign for you, take coins from your address, or create coins against the rules. They can only undo or block recent payments. Small chains have really suffered such attacks, because power for them can be rented cheaply.</p>
          </>
        ),
        ask: { q: "What can a miner with 60% of the hash power do?", options: ["Spend your coins", "Create unlimited coins", "Undo their own recent payments", "Read your private key"], answer: 2, why: "They can rewrite recent history, but every signature and rule is still checked by all nodes." },
      },
      {
        id: "proof-of-stake",
        title: "Proof of stake",
        lead: "Instead of burning energy, validators lock up coins. Those who cheat lose them.",
        demo: "Run validators",
        body: () => (
          <>
            <StakeDemo />
            <p>
              With proof of work a failed attack costs electricity. With proof of stake it costs the attacker&rsquo;s own coins, because two conflicting votes with the same signature are proof of guilt. This is called <strong>slashing</strong>.
            </p>
            <FinalityFigure />
            <p>Ethereum changed from work to stake in September 2022 and cut its energy use by about 99.95%. A validator there needs at least 32 ETH.</p>
            <Table
              head={["", "Proof of work", "Proof of stake"]}
              rows={[
                ["Chance to make a block", "By hash power", "By coins locked"],
                ["Cost of an attack", "Machines and electricity", "Coins that can be destroyed"],
                ["Final", "Never fully, only more and more likely", "Yes, after two thirds have voted"],
                ["Energy", "Very high", "Low"],
                ["Main worry", "Large pools and cheap power", "Large holders and staking services"],
              ]}
            />
          </>
        ),
        ask: { q: "What does slashing punish?", options: ["Being poor", "Signing two conflicting votes", "Sending many payments", "Using a slow computer"], answer: 1, why: "Two signed votes for different blocks at the same height are clear proof of cheating. Being offline costs much less." },
      },
      {
        id: "byzantine-agreement",
        title: "Byzantine agreement",
        lead: "When the members are known, they can simply vote. The hard part is that some may be broken, silent or lying.",
        demo: "Silence a node",
        body: () => (
          <>
            <p>
              The problem is told as a story of generals around a city who must attack together, while some of them are traitors. With messages that can be lost or false, agreement needs more than two thirds of honest members: to survive
              <em> f</em> faulty nodes you need at least 3<em>f</em> + 1 in total.
            </p>
            <PbftDemo />
            <p>
              This is PBFT, published by Castro and Liskov in 1999. It is fast and final, but in its simple form every node talks to every other, so the messages grow with the square of the members. Tendermint, HotStuff and other modern
              protocols build on the same idea.
            </p>
            <Table
              caption="Ways to agree, side by side"
              head={["Method", "Who may join", "Faults it survives", "Used by"]}
              rows={[
                ["Proof of work", "Anyone with machines", "Less than half of the hash power", "Bitcoin"],
                ["Proof of stake", "Anyone with coins to lock", "Less than one third of the stake for finality", "Ethereum"],
                ["Delegated stake", "Voted representatives", "Less than one third of them", "Tron, EOS"],
                ["PBFT family", "Known members", "Less than one third of the nodes", "Tendermint in Cosmos"],
                ["Raft", "Known and trusted members", "Crashes of less than half, but no lies", "Hyperledger Fabric ordering"],
                ["Proof of authority", "Named, approved signers", "Depends on the variant", "Test and company networks"],
              ]}
            />
          </>
        ),
        ask: { q: "You want to survive 2 lying nodes. How many nodes do you need at least?", options: ["3", "5", "6", "7"], answer: 3, why: "The rule is 3f + 1, and 3 × 2 + 1 = 7." },
      },
    ],
  },
  {
    name: "Programs on the chain",
    lessons: [
      {
        id: "smart-contracts",
        title: "Smart contracts",
        lead: "A smart contract is a small program stored on the chain. Everyone can read it, and nobody can stop it or change what it does half way.",
        demo: "Use an escrow",
        body: () => (
          <>
            <EscrowDemo />
            <h3>How a contract runs</h3>
            <Flow steps={[{ title: "Write", text: "Usually in Solidity, Vyper or Rust" }, { title: "Compile", text: "To bytecode for a virtual machine" }, { title: "Deploy", text: "A transaction gives it an address" }, { title: "Call", text: "Users send transactions to it" }, { title: "Agree", text: "Every node runs it and must get the same result" }]} />
            <p>
              Since all nodes must get the same answer, a contract cannot open a web page or ask for the weather. Such facts are brought in by an <strong>oracle</strong>, a service that signs outside data. The contract is then only as honest as its
              oracle.
            </p>
            <p>A contract is also only as good as its code. In the escrow above, a lazy buyer can keep the seller waiting for ever. A better version would add a time limit or a judge. Can you see where?</p>
          </>
        ),
        ask: { q: "Why can a smart contract not simply read a web page?", options: ["Web pages are too long", "Nodes could see different answers and would not agree", "It is against the law", "Contracts have no memory"], answer: 1, why: "Every node must get the same result from the same input. An oracle puts the outside fact on the chain first." },
      },
      {
        id: "gas-and-fees",
        title: "Gas and fees",
        lead: "Every step of a contract is paid for. That stops endless loops and shares out limited space.",
        demo: "Move the base fee",
        body: () => (
          <>
            <p>
              Work is measured in <strong>gas</strong>. A simple payment to an account already in use costs 21,000 gas. Writing new data costs much more than adding two numbers. Your fee is the gas used times the price per gas, and the price is given in <strong>gwei</strong>, a billionth
              of an ETH. If the gas runs out, all changes are undone, but the fee is still lost, because the work was done.
            </p>
            <FeeDemo />
            <Figure caption="Worked example. The network sets the base fee and destroys it. The tip goes to the validator who includes your transaction.">
              <div className="bc-sum">
                <span><b>21,000</b>gas used</span><i>×</i><span><b>20 + 2</b>base fee + tip, gwei</span><i>=</i><span><b>462,000</b>gwei</span><i>=</i><span><b>0.000462</b>ETH</span>
              </div>
            </Figure>
          </>
        ),
        ask: { q: "Your transaction runs out of gas. What happens?", options: ["The changes are undone and the fee is lost", "It continues for free", "The whole block fails", "You get the fee back"], answer: 0, why: "The nodes did the work, so they are paid. The state returns to what it was before." },
      },
      {
        id: "tokens-and-defi",
        title: "Tokens, NFTs and DeFi",
        lead: "With contracts, anyone can make a new kind of token and the markets around it.",
        demo: "Trade with a pool",
        body: () => (
          <>
            <Table
              caption="Common token standards on Ethereum"
              head={["Standard", "What it is", "Example of use"]}
              rows={[
                ["ERC-20", "Units that are all alike", "Stablecoins, votes, shares of a pool"],
                ["ERC-721", "Each token is different (NFT)", "Certificates, tickets, title deeds"],
                ["ERC-1155", "Both kinds in one contract", "Items in a game"],
              ]}
            />
            <p>An NFT proves who holds a token. It does not by itself prove that a picture is original, or that you own the rights in it. Often the token holds only a link and a hash.</p>
            <h3>An exchange without an order book</h3>
            <AmmDemo />
            <p>
              Lending, stablecoins and derivatives are built from the same bricks, and this is called decentralised finance, or DeFi. The bricks can be joined freely, which is their strength and their danger: a fault in one spreads to
              all that stand on it.
            </p>
          </>
        ),
        ask: { q: "A pool keeps x × y the same. You buy a large part of its ETH. What happens to the price?", options: ["It stays the same", "It falls", "It rises more and more steeply", "It becomes zero"], answer: 2, why: "The less ETH is left, the more dollars each further ETH must bring to keep the product equal." },
      },
      {
        id: "scaling",
        title: "Scaling and layer 2",
        lead: "If every node repeats all the work, a network is only as fast as one node. There are ways round this.",
        demo: "Open a channel",
        body: () => (
          <>
            <TrilemmaFigure />
            <ThroughputDemo />
            <h3>Payment channels</h3>
            <p>Two people who pay each other often can keep the score between themselves and tell the chain only the result. The Lightning Network joins such channels into a web, so that you can pay people with whom you have no channel.</p>
            <ChannelDemo />
            <h3>Rollups</h3>
            <RollupFigure />
            <Table
              head={["Way", "Idea", "Price you pay"]}
              rows={[
                ["Bigger blocks", "More payments per block", "Fewer people can run a node"],
                ["Sharding", "Nodes share out the data", "Harder design, messages between shards"],
                ["Payment channel", "Settle only the result", "Coins are locked, best for repeated payments"],
                ["Optimistic rollup", "Accept, unless someone proves an error", "Withdrawals to the main chain take days"],
                ["Zero-knowledge rollup", "Prove every batch", "Making proofs needs strong machines"],
                ["Sidechain", "Another chain with a bridge", "You must trust that chain and the bridge"],
              ]}
            />
          </>
        ),
        ask: { q: "What does a rollup put on the main chain?", options: ["Nothing", "Every payment, one by one", "A compressed batch with data and a proof or a chance to object", "Only the name of its owner"], answer: 2, why: "The main chain keeps enough to check the rollup or to rebuild its state." },
      },
      {
        id: "zero-knowledge",
        title: "Zero-knowledge proofs",
        lead: "How to convince someone that a statement is true and tell them nothing else.",
        demo: "Enter the cave",
        body: () => (
          <>
            <CaveDemo />
            <p>
              Each round halves the chance of a bluff. After 20 rounds it is below one in a million, and still you have not heard the word. The story was told by Quisquater, Guillou and others in 1989 under the title &ldquo;How to explain
              zero-knowledge protocols to your children&rdquo;.
            </p>
            <SchnorrDemo />
            <p>
              On a blockchain nobody can wait for questions, so the challenge is made by hashing the first message. That turns the talk into one proof that anyone can check later. The big families are <strong>SNARKs</strong>, with very short proofs, and{" "}
              <strong>STARKs</strong>, with longer proofs that rest only on hashes and need no secret setup.
            </p>
            <h3>Where it is used</h3>
            <ul>
              <li>Hidden payments: the amounts add up, but nobody sees them.</li>
              <li>Zero-knowledge rollups: thousands of payments, one short proof.</li>
              <li>Identity: prove that you are over 18 without showing your date of birth.</li>
              <li>Voting: prove that a vote is valid without showing the choice.</li>
            </ul>
          </>
        ),
        ask: { q: "A bluffer has a 1 in 2 chance per round. What is the chance to pass 10 rounds?", options: ["1 in 20", "1 in 100", "1 in 1,024", "1 in 2"], answer: 2, why: "One half multiplied by itself ten times is 1/1,024." },
      },
      {
        id: "interoperability",
        title: "Connecting blockchains",
        lead: "There are many chains, and by nature none of them can see the others.",
        demo: "Swap across chains",
        body: () => (
          <>
            <SwapDemo />
            <p>This is a <strong>hash time-locked contract</strong>. The order of the time limits matters: the person who knows the secret must have the shorter chance to use it, so that the other always has time left.</p>
            <BridgeFigure />
            <Table
              head={["Method", "Who do you trust?", "Can carry"]}
              rows={[
                ["Atomic swap", "Only the two chains", "Coins of two people who trade"],
                ["Light client bridge, as in IBC", "The consensus of both chains", "Any message"],
                ["Bridge with a committee", "The members of the committee", "Any message"],
                ["Relay chain, as in Polkadot", "The shared relay chain", "Any message between its parachains"],
              ]}
            />
            <p>Bridges run by a few key holders have been the weakest point of the field. In March 2022, attackers who had taken 5 of 9 keys of the Ronin bridge took more than 600 million US dollars.</p>
          </>
        ),
        ask: { q: "In an atomic swap, why does Bala's lock run out before Alice's?", options: ["Chain B is faster", "So that he still has time to use the secret after she reveals it", "To pay less gas", "It makes no difference"], answer: 1, why: "Alice reveals the secret when she claims on chain B. Bala then needs time to claim on chain A." },
      },
      {
        id: "cosmos",
        title: "Cosmos, a network of blockchains",
        lead: "Most projects build a program on somebody else's chain. Cosmos gives you the parts to build a whole chain of your own, and a common language to talk to the others.",
        demo: "Run validators, send ATOM",
        body: () => (
          <>
            <p>
              On a shared chain all programs compete for the same space and live by the same rules. A chain of its own can choose its fees, its speed and its members. The price is that it must find its own validators. Cosmos lowers that
              price with three building blocks:
            </p>
            <ul>
              <li><strong>CometBFT</strong> (formerly Tendermint) spreads transactions and brings the validators to agreement. You do not have to write consensus yourself.</li>
              <li><strong>The Cosmos SDK</strong> is a kit of modules for accounts, staking, votes and more. You add the one that makes your chain special.</li>
              <li><strong>IBC</strong>, short for Inter-Blockchain Communication, carries coins and messages between chains without a trusted middleman.</li>
            </ul>
            <CosmosStackFigure />
            <h3>How a block is agreed on</h3>
            <p>A known set of validators votes in two rounds. More than two thirds of the voting power is needed each time. A block that gets there is final at once: there is no waiting for confirmations and there are no forks to choose from.</p>
            <CometDemo />
            <h3>Many chains, one language</h3>
            <CosmosMapFigure />
            <p>
              Each chain keeps a small <strong>light client</strong> of the other: the headers and the validators who sign them. A <strong>relayer</strong> is only a messenger. It cannot cheat, because every packet comes with a Merkle proof
              that the receiving chain checks by itself.
            </p>
            <IbcDemo />
            <p>
              The vouchers on the other chain are as good as the chain they come from and the chain they sit on. If a chain is taken over by its own validators, IBC cannot repair that. It only keeps the damage from
              creating coins on other chains out of nothing.
            </p>
            <h3>The Cosmos Hub and ATOM</h3>
            <p>
              The idea was described by Jae Kwon and Ethan Buchman in 2016, and the first chain, the <strong>Cosmos Hub</strong>, started on 13 March 2019. IBC arrived there in February 2021. Its coin ATOM is staked by the validators and by
              people who delegate to them. Delegators share in the rewards, and also in the punishment.
            </p>
            <Table
              caption="Settings of the Cosmos Hub, as reported at the end of October 2026"
              head={["Setting", "Value", "What it does"]}
              rows={[
                ["Active validators", "Up to 180", "Only those with the most stake vote"],
                ["Time to take stake back", "21 days", "Cheats can still be punished in this time"],
                ["Signing two blocks at one height", "5% of the stake is lost", "Makes cheating dear"],
                ["Being offline too long", "0.01% is lost, and a pause of 10 minutes", "A small push to stay awake"],
                ["New ATOM per year", "7% to 10%", "Rises when less than 67% is staked"],
              ]}
            />
            <p>
              Not everything went as planned. The Hub once offered its validators to protect smaller chains, but this service was removed in September 2026. In the same month the Hub stood still for about a day after an attack on Neutron,
              one of its neighbours. In 2025 a new version, IBC v2, made the protocol simpler and opened the way to Ethereum.
            </p>
            <Table
              caption="Three ways to live with many chains"
              head={["", "Cosmos", "Polkadot", "Ethereum rollups"]}
              rows={[
                ["Who protects a chain", "Its own validators", "The shared relay chain", "Ethereum"],
                ["Freedom of design", "Greatest", "Great", "Within the limits of the rollup"],
                ["How they talk", "IBC, chain to chain", "Through the relay chain", "Through Ethereum or bridges"],
                ["Main weakness", "A small chain is cheap to attack", "Depends on one centre", "Many still have a single operator"],
              ]}
            />
          </>
        ),
        ask: { q: "Validators with 40% of the voting power of a Cosmos chain go offline. What happens?", options: ["The chain splits in two", "The other 60% go on as before", "The chain stops until more than two thirds are back", "All coins are lost"], answer: 2, why: "More than two thirds must sign. CometBFT stops rather than risk two different histories. The coins are safe, but nobody can move them for a while." },
      },
    ],
  },
  {
    name: "Real use",
    lessons: [
      {
        id: "types",
        title: "Public, private and consortium chains",
        lead: "Not every blockchain is open to all. Companies and governments often use one with a guest list.",
        demo: "Do you need one?",
        body: () => (
          <>
            <Table
              head={["", "Public", "Consortium", "Private"]}
              rows={[
                ["Who may read", "Everyone", "Members, or as agreed", "One organisation"],
                ["Who may write", "Everyone", "Members", "One organisation"],
                ["Agreement", "Work or stake", "Voting among known members", "Voting or a simple order"],
                ["Speed", "Low to medium", "High", "High"],
                ["Needs its own coin", "Usually", "No", "No"],
                ["Example", "Bitcoin, Ethereum", "Hyperledger Fabric among several companies", "Tests inside one company"],
              ]}
            />
            <h3>Hyperledger Fabric, a chain for organisations</h3>
            <FabricFigure />
            <p>Fabric has no miners and no coin. Each organisation runs its own peers, members carry certificates, and <strong>channels</strong> keep some data visible only to those concerned. Its contracts are called chaincode.</p>
            <ChooseDemo />
          </>
        ),
        ask: { q: "One trusted hospital keeps its own staff list. What does it need?", options: ["A public blockchain", "A consortium blockchain", "An ordinary database", "Its own coin"], answer: 2, why: "One writer whom everybody trusts does not need a blockchain. A database is simpler and faster." },
      },
      {
        id: "security",
        title: "Attacks and defences",
        lead: "The mathematics rarely breaks. Programs, keys and people do.",
        demo: "Attack a contract",
        body: () => (
          <>
            <ReentrancyDemo />
            <p>
              This is <strong>reentrancy</strong>. In June 2016 it was used to drain about 3.6 million ETH from a contract called The DAO, and Ethereum was split into two chains over what to do about it. The defence is a habit: check first, then
              update your own books, and only then talk to others.
            </p>
            <Table
              caption="Attacks, layer by layer"
              head={["Layer", "Attack", "What happens", "Defence"]}
              rows={[
                ["Data", "Weak or reused random numbers", "The private key can be worked out", "Tested libraries, fixed rules for the random number"],
                ["Network", "Eclipse", "A victim sees only the attacker's nodes", "Many, varied connections"],
                ["Network", "Sybil", "One person plays a thousand nodes", "Count work or stake, not nodes"],
                ["Consensus", "51% attack", "Recent payments are undone", "Wait longer, more honest power"],
                ["Consensus", "Selfish mining", "Blocks are held back to waste others' work", "Quick spreading, better tie rules"],
                ["Contract", "Reentrancy", "A function is entered again too early", "Update before calling, use a lock"],
                ["Contract", "Oracle manipulation", "A false price starts a cheap loan", "Several sources, average over time"],
                ["Contract", "Missing access check", "Anyone can call an owner's function", "Reviews, tests, audits"],
                ["People", "Phishing", "The user signs or types away the keys", "Hardware wallet, read before you sign"],
              ]}
            />
          </>
        ),
        ask: { q: "What is the safest order inside a withdraw function?", options: ["Pay, update, check", "Check, pay, update", "Check, update, pay", "Update, pay, check"], answer: 2, why: "When the payment starts, the books already show zero, so a second call gets nothing." },
      },
      {
        id: "quantum",
        title: "Blockchain and quantum computers",
        lead: "A large quantum computer would break today's signatures. It would hardly hurt hashing.",
        demo: "Catch a spy",
        body: () => (
          <>
            <Table
              head={["Part", "Quantum attack", "Effect", "Answer"]}
              rows={[
                ["ECDSA and Schnorr signatures", "Shor's algorithm", "Private key found from the public key", "New signature schemes"],
                ["SHA-256", "Grover's algorithm", "Search falls from 2²⁵⁶ to about 2¹²⁸ steps", "Still strong enough"],
                ["Mining", "Grover's algorithm", "Some gain in theory, hard to use in practice", "Difficulty adjusts"],
              ]}
            />
            <p>
              No such machine exists today. Two answers are being prepared. <strong>Post-quantum cryptography</strong> uses other mathematics on ordinary computers. In August 2024 NIST published ML-DSA (FIPS 204) and SLH-DSA (FIPS 205) for signatures. The
              cost is size: an ML-DSA-44 signature has 2,420 bytes, against about 64 for ECDSA, and on a blockchain every byte is stored by everyone.
            </p>
            <p>The other answer is <strong>quantum key distribution</strong>, where physics protects the exchange of a key between two places. The first protocol, by Bennett and Brassard in 1984, is called BB84.</p>
            <QkdFigure />
            <Bb84Demo />
            <p>With a spy who measures every photon, about 25% of the kept bits are wrong. That is easy to notice, so the two simply throw the key away and try again.</p>
          </>
        ),
        ask: { q: "Which part of a blockchain is most at risk from a large quantum computer?", options: ["Merkle trees", "Digital signatures on elliptic curves", "The order of blocks", "The peer-to-peer network"], answer: 1, why: "Shor's algorithm would find a private key from a public one. Hashes lose strength, but stay out of reach." },
      },
      {
        id: "applications",
        title: "Uses and my research",
        lead: "Where a shared, tamper-evident record helps, and the papers in which my co-authors and I worked on it.",
        body: (papers) => (
          <>
            <IotFigure />
            <Table
              head={["Field", "What goes on the chain", "What it helps with"]}
              rows={[
                ["Vehicles", "Service history, location proofs, traded energy", "Honest resale, trust between vehicles and grid"],
                ["Internet of Things", "Hashes of readings, device identities", "Finding changed or false data"],
                ["Voting", "Encrypted votes and proofs", "Checking the count without a single authority"],
                ["Supply chain", "Every handover, signed", "Tracing goods to their source"],
                ["Health", "Consent and access log, not the records", "Knowing who read what"],
                ["Law and police", "Hash and custody of evidence", "Showing that evidence was not changed"],
                ["Education", "Hash of a degree", "Quick checking of certificates"],
                ["Finance", "Tokens and settlement", "Faster settlement between institutions"],
              ]}
            />
            <p>
              Two warnings belong here. A blockchain keeps data unchanged, but cannot know if it was true when it was written. And personal data should never be put on a chain, not even encrypted, because it can never be deleted.
            </p>
            <h3>My papers on blockchain</h3>
            <ol className="bc-papers">
              {papers.map((paper) => (
                <li key={paper.doi || paper.title}>
                  {paper.doi ? <Out href={paper.doi}>{paper.title}</Out> : paper.title}
                  <span>{paper.venue}, {paper.year}</span>
                </li>
              ))}
            </ol>
          </>
        ),
        ask: { q: "A sensor sends a false reading, and it is stored on a blockchain. What can we say?", options: ["The chain corrects it", "It is now true", "It is still false, but we can prove it was not changed since", "It is deleted after a day"], answer: 2, why: "A blockchain protects data after it is written. The quality of the source is a separate question." },
      },
    ],
  },
  {
    name: "Practice",
    lessons: [
      {
        id: "build-in-python",
        title: "Build your own in Python",
        lead: "About 70 lines, no libraries to install. It has everything from lessons 2 to 8 except signatures.",
        body: () => (
          <>
            <ol>
              <li>Copy the program into a file called <code>chain.py</code>.</li>
              <li>Run it with <code>python chain.py</code>. It mines three blocks, pays, and checks itself.</li>
              <li>It then cheats on purpose. The last line must say <code>False</code>.</li>
            </ol>
            <Code label="chain.py" text={PYTHON} />
            <Code label="What you should see" text={"Asha: 30\nBala: 70\nValid: True\nValid after cheating: False"} />
            <h3>Make it better</h3>
            <ul>
              <li>Set <code>zeros=5</code> and measure how much longer it takes.</li>
              <li>Replace the list of payments in the hash by its Merkle root (lesson 4).</li>
              <li>Add keys, and accept only signed payments (lesson 3). The package <code>ecdsa</code> helps.</li>
              <li>Run two copies and let them exchange chains (lesson 7). The one with more work wins.</li>
            </ul>
          </>
        ),
      },
      {
        id: "quiz",
        title: "Test yourself",
        lead: "Ten questions, picked at random from all lessons. The answer is explained each time.",
        body: () => <Quiz questions={questions} />,
      },
      {
        id: "glossary",
        title: "Words, formulas and sources",
        lead: "Short meanings of the words in this course, the original papers behind it, and all formulas on one page.",
        body: () => (
          <>
            <Glossary />
            <h3>Original sources</h3>
            <ul className="bc-papers">
              {SOURCES.map(([what, where, href]) => <li key={href}><Out href={href}>{what}</Out><span>{where}</span></li>)}
            </ul>
            <p className="bc-note">
              The step from hash to block, chain, copies and coins follows a teaching order made popular by Anders Brownworth&rsquo;s <Out href="https://andersbrownworth.com/blockchain/">blockchain demo</Out>. The text, drawings and programs on this
              page were made new for this site in December 2026.
            </p>
          </>
        ),
      },
    ],
  },
];

const SOURCES: [string, string, string][] = [
  ["Bitcoin: A Peer-to-Peer Electronic Cash System", "S. Nakamoto, 2008", "https://bitcoin.org/bitcoin.pdf"],
  ["How to time-stamp a digital document", "S. Haber and W. S. Stornetta, Journal of Cryptology, 1991", "https://doi.org/10.1007/BF00196791"],
  ["A Digital Signature Based on a Conventional Encryption Function", "R. C. Merkle, CRYPTO '87", "https://doi.org/10.1007/3-540-48184-2_32"],
  ["Secure Hash Standard, FIPS 180-4", "NIST", "https://csrc.nist.gov/pubs/fips/180-4/upd1/final"],
  ["The Byzantine Generals Problem", "L. Lamport, R. Shostak and M. Pease, 1982", "https://doi.org/10.1145/357172.357176"],
  ["Practical Byzantine Fault Tolerance", "M. Castro and B. Liskov, OSDI 1999", "https://www.usenix.org/conference/osdi-99/practical-byzantine-fault-tolerance"],
  ["Analysis of hashrate-based double-spending", "M. Rosenfeld, 2014", "https://arxiv.org/abs/1402.2009"],
  ["Ethereum: A Secure Decentralised Generalised Transaction Ledger", "G. Wood", "https://ethereum.github.io/yellowpaper/paper.pdf"],
  ["EIP-1559: Fee market change", "V. Buterin and others", "https://eips.ethereum.org/EIPS/eip-1559"],
  ["The latest gossip on BFT consensus (Tendermint)", "E. Buchman, J. Kwon and Z. Milosevic, 2018", "https://arxiv.org/abs/1807.04938"],
  ["The Interblockchain Communication Protocol", "C. Goes, 2020", "https://arxiv.org/abs/2006.15918"],
  ["Majority is not Enough: Bitcoin Mining is Vulnerable", "I. Eyal and E. G. Sirer, 2013", "https://arxiv.org/abs/1311.0243"],
  ["Impossibility of Distributed Consensus with One Faulty Process", "M. Fischer, N. Lynch and M. Paterson, 1985", "https://doi.org/10.1145/3149.214121"],
  ["Hyperledger Fabric", "E. Androulaki and others, EuroSys 2018", "https://doi.org/10.1145/3190508.3190538"],
  ["Efficient signature generation by smart cards", "C. P. Schnorr, Journal of Cryptology, 1991", "https://doi.org/10.1007/BF00196725"],
  ["How to Explain Zero-Knowledge Protocols to Your Children", "J.-J. Quisquater, L. Guillou and others, CRYPTO '89", "https://doi.org/10.1007/0-387-34805-0_60"],
  ["Quantum cryptography: Public key distribution and coin tossing", "C. H. Bennett and G. Brassard, 1984, reprinted 2014", "https://doi.org/10.1016/j.tcs.2014.05.025"],
  ["Do you Need a Blockchain?", "K. Wüst and A. Gervais, 2018", "https://doi.org/10.1109/CVCBT.2018.00011"],
];

const questions = parts.flatMap((part) => part.lessons.flatMap((lesson) => (lesson.ask ? [{ ...lesson.ask, from: lesson.title, id: lesson.id }] : [])));

export { parts };
