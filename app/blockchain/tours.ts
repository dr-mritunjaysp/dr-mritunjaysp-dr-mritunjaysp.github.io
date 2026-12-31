/** What a demo does when a visitor presses "Watch how it works": it uses the real controls and explains each step. */
export type Step = {
  say: string;
  /** Start of the words on a button, or of its label for screen readers. */
  press?: string;
  slide?: [string, number];
  type?: [string, string];
  pick?: [string, string];
  /** Which one, when several controls have the same name. */
  nth?: number;
  /** Extra time to look, in milliseconds. */
  wait?: number;
};

export const TOURS: Record<string, Step[]> = {
  "Two texts, two fingerprints": [
    { say: "Two texts that are nearly the same. Look at their hashes." },
    { say: "I type a new text in box A. The hash changes with every letter.", type: ["Text A", "Pay Bala 100 coins"] },
    { say: "Now the same text in box B. Equal texts give equal hashes, always.", type: ["Text B", "Pay Bala 100 coins"] },
    { say: "One letter is different now. About half of the 256 bits have flipped.", type: ["Text B", "Pay Bala 900 coins"], wait: 1500 },
  ],
  "Find a real collision": [
    { say: "Only the first 16 bits of the hash count here. I look for two files that share them.", press: "Find a collision" },
    { say: "Found. Two different names, the same first digits. It took a few hundred tries, not 65,536." , wait: 800 },
    { say: "Twenty more searches. Their average lies near the line from the theory.", press: "Find 20 more" },
    { say: "With 20 bits there are 16 times as many hashes.", press: "20 bits" },
    { say: "But the search is only about 4 times as long: the square root.", press: "Find 20 more", wait: 1200 },
  ],
  "Watch SHA-256 work": [
    { say: "The text fills the first words. Zeros follow, and the last word holds the length in bits." },
    { say: "Round by round, one word is stirred in. Only a and e get new values, the others move down one place.", press: "Next round" },
    { say: "Now all rounds in a row. The marked words are the four from which a later word is made.", press: "Run", wait: 5500 },
    { say: "After 64 rounds the registers are added to the starting values. That is the hash.", slide: ["Round", 64], wait: 2000 },
    { say: "One new letter, and every word and register is different.", type: ["Text", "Asha pays Bala 6"] },
    { say: "Compare the end result with the one before.", slide: ["Round", 64], wait: 1500 },
  ],
  "Sign a payment, then try to forge it": [
    { say: "Asha signs with her private key. Bala receives the message and the signature.", press: "Sign and send" },
    { say: "Now a thief changes the amount on the way. The signature no longer fits.", type: ["Message as received", "Pay 500 coins to Bala"], wait: 1200 },
    { say: "Asha signs the true message again, and all is well.", press: "Sign and send" },
    { say: "With a new key pair she gets a new address, and everything still works.", press: "New key pair", wait: 800 },
  ],
  "Walk on a curve you can see": [
    { say: "The green point is G. One step leads nowhere yet: d is 1." },
    { say: "I take 30 steps. The orange point jumps all over the field.", slide: ["Private key d", 30], wait: 1000 },
    { say: "At step 78 it stands right below G. One more step and the walk starts again.", slide: ["Private key d", 78], wait: 1000 },
    { say: "Now a single addition. The small dots are the line through P and Q.", press: "Adding two points", wait: 1500 },
    { say: "Other points, same rule. The line below shows every step of the calculation.", slide: ["P is this many", 21], wait: 1500 },
    { say: "If P and Q are the same point, the line is the tangent.", slide: ["Q is this many", 21], wait: 1500 },
  ],
  "Sign with numbers you can check by hand": [
    { say: "Read the lines from top to bottom: public key, random point, signature, check." },
    { say: "Another private key. All later lines follow it, and the check still passes.", slide: ["Private key d", 44], wait: 1200 },
    { say: "Bala gets a changed message. His point is now somewhere else: rejected.", press: "Change the message", wait: 1800 },
    { say: "Back to the true message.", press: "Change the message" },
    { say: "Now the great mistake: a second message with the same k. The thief works out k, and then the private key.", press: "Sign a second message", wait: 3000 },
  ],
  "Build a Merkle tree and prove one payment": [
    { say: "Four payments at the bottom, one root at the top. The marked hashes prove payment 2." },
    { say: "To prove payment 4, other hashes are needed, but again only two.", press: "Prove 4", wait: 1000 },
    { say: "I change payment 3. The change climbs up to the root.", type: ["Payment 3", "Chitra pays Dev 900"], wait: 1500 },
    { say: "The root in the header no longer fits, so everybody notices.", press: "Prove 3", wait: 800 },
  ],
  "Mine one block": [
    { say: "This block has no valid hash yet. Let us mine: one nonce after another is tried.", press: "Mine", wait: 1500 },
    { say: "Found. The hash starts with enough zeros, and the block is green.", wait: 800 },
    { say: "I change the data. The old nonce is worthless at once.", type: ["Data", "Asha pays Bala 500"] },
    { say: "The work must be done again.", press: "Mine", wait: 2000 },
  ],
  "Break the chain, then repair it": [
    { say: "Five blocks, and each holds the hash of the one before." },
    { say: "I change one number in block 2. Blocks 2 to 5 break.", type: ["Data", "Asha pays Bala 500"], nth: 1, wait: 1500 },
    { say: "To hide the change, every one of these blocks must be mined again.", press: "Mine every broken block", wait: 3500 },
    { say: "All green again. With only one copy, a cheat gets away with it. The next lesson shows the answer." },
  ],
  "Three copies of one ledger": [
    { say: "Three cities hold the same chain. All last hashes are equal." },
    { say: "Somebody in Dehradun changes a payment in the last block.", type: ["Data", "Bala pays Chitra 900"], nth: 2, wait: 1000 },
    { say: "They mine the block again, so their own copy looks valid.", press: "Mine", nth: 2, wait: 2500 },
    { say: "But the last hash is different from the other two. The majority replaces the false copy.", press: "Copy the majority", wait: 1500 },
  ],
  "Coins are just entries that everyone checks": [
    { say: "Each block makes 50 new coins. Balances are the sum of all entries." },
    { say: "Asha has 50 coins. I let her pay 60.", type: ["Coins, Asha", "60"], wait: 1500 },
    { say: "I mine the broken block again, so that its hash is fine.", press: "Mine", nth: 1, wait: 2500 },
    { say: "The rule is still broken: she pays more than she has. No honest node accepts this, whatever the work.", wait: 1200 },
  ],
  "Pay with coins that cannot be cut": [
    { say: "Asha has pieces of 7, 4, 2 and 1. She wants to pay 5." },
    { say: "The piece of 7 is spent whole. 5 go to Bala, the rest comes back as change.", press: "Pay Bala", wait: 1500 },
    { say: "Now a larger amount. Several pieces are needed together.", slide: ["Amount", 6], wait: 1000 },
    { say: "Again the old pieces are gone and a new one appears.", press: "Pay Bala", wait: 1500 },
  ],
  "Watch a payment spread": [
    { say: "One computer sends a payment. It tells its neighbours, and they tell theirs.", press: "Send from computer", wait: 3000 },
    { say: "I switch to turning computers off.", press: "Switch it off or on" },
    { say: "Computer 5 goes dark.", press: "Computer 5" },
    { say: "Computer 9 as well.", press: "Computer 9" },
    { say: "The payment finds another way.", press: "Send from computer", wait: 3000 },
  ],
  "Who finds the next block?": [
    { say: "Hash power is the number of tickets in a lottery. Blocks are being found.", press: "Start mining", wait: 4500 },
    { say: "In a short run, luck decides. Let us pause.", press: "Pause" },
    { say: "Now 500 blocks at once. The share of blocks comes close to the share of power.", press: "Run 500 blocks", wait: 1500 },
  ],
  "How long until the next block?": [
    { say: "I time 2,000 blocks. Short waits are common, long ones are rare.", press: "Time 2,000 blocks", wait: 1500 },
    { say: "More blocks, and the bars settle on the curve from the theory.", press: "Time 2,000 blocks", wait: 1000 },
    { say: "Suppose you have waited 15 minutes already. How much longer? Still about 10 minutes.", slide: ["You have waited", 15], wait: 2500 },
  ],
  "Difficulty keeps the rhythm": [
    { say: "In period 4 the hash power grows. Blocks come too fast, then the difficulty follows." },
    { say: "With 8 times the power the correction needs two periods, since one step is at most a factor of 4.", slide: ["Hash power", 8], wait: 1800 },
    { say: "Now half of the miners leave. Blocks are slow at first, then back at 10 minutes.", slide: ["Hash power", 0.5], wait: 1800 },
  ],
  "Race against the honest chain": [
    { say: "The attacker mines a secret chain. One race.", press: "Run one race", wait: 5000 },
    { say: "One race says little. Here are 5,000, next to the formula.", press: "Run 5,000 races", wait: 1500 },
    { say: "The shop waits for only one block. The danger is far greater.", slide: ["Blocks you wait", 1], wait: 1500 },
    { say: "With more than half of the power the attacker always wins in the end.", slide: ["Attacker", 55], wait: 1500 },
  ],
  "Run a proof of stake network": [
    { say: "A slot begins. One validator proposes, chosen by stake, and the others vote.", press: "Next slot", wait: 1200 },
    { say: "Bala now signs two different votes.", pick: ["Behaviour of Bala", "cheat"] },
    { say: "The two signatures are proof. Bala loses stake and is removed.", press: "Next slot", wait: 2000 },
    { say: "The others go on without him.", press: "Next slot", wait: 1200 },
  ],
  "Agreement with faulty members": [
    { say: "Four nodes, one of them silent. Three phases of messages follow.", press: "Play the messages", wait: 4000 },
    { say: "Agreement. Now node 3 falls silent too.", press: "Node 3", wait: 500 },
    { say: "Two of four are too few. No agreement, but no wrong answer either.", press: "Play the messages", wait: 4000 },
    { say: "Node 3 comes back, and the group can decide again.", press: "Node 3", wait: 800 },
  ],
  "An escrow that no one can cheat": [
    { say: "The buyer pays 4 ETH into the contract. The code that runs is marked.", press: "deposit()", wait: 1800 },
    { say: "The seller tries to release the money.", press: "The seller" },
    { say: "Refused: only the buyer may do this.", press: "confirmDelivery()", wait: 1800 },
    { say: "The goods have arrived, so the buyer steps in.", press: "The buyer" },
    { say: "Now the seller is paid, and the contract is empty.", press: "confirmDelivery()", wait: 1800 },
  ],
  "Run a program on a tiny virtual machine": [
    { say: "The program computes (3 + 4) × 5. Watch the stack grow and shrink.", press: "Run", wait: 9500 },
    { say: "The result 35 is stored. Almost all of the gas went into that one write.", wait: 800 },
    { say: "Now with too little gas.", press: "15,000" },
    { say: "It fails at the write, and everything is undone.", press: "Run", wait: 8500 },
    { say: "And a loop that never ends by itself.", press: "Endless loop" },
    { say: "Each round costs 12 gas, so it stops after 10 rounds.", press: "Run", wait: 13500 },
  ],
  "How the base fee finds its level": [
    { say: "Demand is normal, and the fee hardly moves.", press: "Run", wait: 3500 },
    { say: "Many people want in at once. Blocks are full and the fee climbs by 12.5% each time.", slide: ["Demand", 1.5], wait: 6000 },
    { say: "Demand falls again, and so does the fee.", slide: ["Demand", 0.4], wait: 5000 },
    { say: "Pause. The fee always looks for the level at which blocks are half full.", press: "Pause" },
  ],
  "Trade against a formula": [
    { say: "10 ETH are sold. The point moves along the curve.", press: "Sell 10 ETH", wait: 1500 },
    { say: "A larger trade gets a worse price for each ETH.", slide: ["ETH to sell", 60], wait: 1500 },
    { say: "Sold. Look at how far the price has fallen.", press: "Sell 60 ETH", wait: 1500 },
  ],
  "Own a part of the pool": [
    { say: "ETH has doubled. The pool share is worth 5.7% less than simply keeping both." },
    { say: "The further the price goes, the larger the gap.", slide: ["Price of ETH", 9000], wait: 1500 },
    { say: "It is the same in the other direction.", slide: ["Price of ETH", 500], wait: 1500 },
    { say: "Back at the starting price the loss is gone. Hence the name impermanent loss.", slide: ["Price of ETH", 2000], wait: 1000 },
  ],
  "Many payments, two transactions": [
    { say: "Both lock 10 coins. This is the first transaction on the chain.", press: "Open the channel", wait: 1000 },
    { say: "Asha pays 1. They only sign a new split, nothing goes on the chain.", press: "Asha pays 1" },
    { say: "Again.", press: "Asha pays 1" },
    { say: "A hundred small payments, still at no cost.", press: "100 small payments", wait: 800 },
    { say: "At the end one transaction settles everything.", press: "Close the channel", wait: 1000 },
  ],
  "Lose half of the data and get it back": [
    { say: "Four letters became eight pieces. I lose four of them at random.", press: "Lose any four", wait: 1500 },
    { say: "The other four still give the whole word." , wait: 800 },
    { say: "A phone asks for 20 random pieces. A cheat stays hidden with less than one chance in a million.", slide: ["Random pieces", 20], wait: 1500 },
  ],
  "Why not just make blocks bigger?": [
    { say: "These are the settings of an early blockchain: small blocks, a few payments per second." },
    { say: "Bigger blocks mean more payments per second.", slide: ["Block size", 32], wait: 1200 },
    { say: "And faster ones. But look at the disk space per year.", slide: ["Time between blocks", 2], wait: 2000 },
  ],
  "Prove you know a secret without telling it": [
    { say: "Peggy is bluffing. One round, and with luck she gets through.", press: "Play one round", wait: 2800 },
    { say: "Now somebody who really knows the word.", press: "Knows the word" },
    { say: "Twenty rounds, and she never fails. A bluffer would need a luck of one in a million.", press: "Play 20 rounds", wait: 2500 },
  ],
  "The same idea with numbers": [
    { say: "Both sides of the check give the same number." },
    { say: "Victor asks something else, and it still fits.", slide: ["Victor", 500], wait: 1500 },
    { say: "Now Peggy answers without knowing x. The check fails.", press: "Let Peggy answer", wait: 2000 },
  ],
  "Swap coins across two chains": [
    { say: "Alice locks her coin on chain A.", press: "1. Alice", wait: 600 },
    { say: "Bala sees the lock and does the same on chain B.", press: "2. Bala", wait: 600 },
    { say: "Alice claims on chain B. To do so she must show the secret to all.", press: "3. Alice", wait: 1000 },
    { say: "Bala uses the same secret on chain A. Both are paid.", press: "4. Bala", wait: 1000 },
  ],
  "Make blocks the Cosmos way": [
    { say: "The validator with the ring proposes. Then all vote twice, and the block is final.", press: "Run", wait: 5500 },
    { say: "I switch Asha off. She has 30 of 100 units.", press: "Asha, power", wait: 500 },
    { say: "70 are left, just above two thirds. Blocks go on, but when it is her turn, a round is lost.", wait: 6500 },
    { say: "Now Esha goes off as well. Only 60 are left.", press: "Esha, power", wait: 500 },
    { say: "The chain stops. It would rather wait than make two different histories.", wait: 4500 },
    { say: "Asha comes back, and it goes on at once.", press: "Asha, power", wait: 4500 },
    { say: "Pause. Over many blocks, the share of each validator follows its power.", press: "Pause" },
  ],
  "Send ATOM to another chain": [
    { say: "5 ATOM are locked on the Hub. They never leave it.", press: "Send 5 ATOM", wait: 1500 },
    { say: "A relayer carries the packet with a proof.", press: "Relayer carries", wait: 1500 },
    { say: "Osmosis checks the proof by itself and makes 5 vouchers.", press: "Osmosis checks", wait: 1500 },
    { say: "The answer goes back, and the transfer is complete.", press: "Relayer brings", wait: 1500 },
    { say: "Now the way home: the vouchers are destroyed.", press: "Send the vouchers", wait: 1200 },
    { say: "The packet travels back.", press: "Relayer carries", wait: 1200 },
    { say: "The escrow opens, and Asha has her real ATOM again.", press: "Hub checks", wait: 1500 },
    { say: "What if the relayer lies?", press: "Lies" },
    { say: "Asha sends 5 ATOM again.", press: "Send 5 ATOM", wait: 800 },
    { say: "The relayer writes 500 on the packet.", press: "Relayer carries", wait: 1200 },
    { say: "The proof does not fit. Refused, and no coin is made.", press: "Osmosis checks", wait: 2000 },
  ],
  "Do you need a blockchain?": [
    { say: "An example: five hospitals want to share a record of who read which file. They need stored data.", press: "Yes" },
    { say: "Several of them write.", press: "Yes" },
    { say: "There is no single party that all trust and that is always there.", press: "No" },
    { say: "The writers are known.", press: "Yes" },
    { say: "Not all of them are trusted.", press: "No", wait: 2500 },
  ],
  "Empty a vault with one mistake": [
    { say: "The version with the mistake pays first and writes later. Watch the marked line.", press: "Run the attack", wait: 13000 },
    { say: "Now the repaired version, with two lines swapped.", press: "Repaired" },
    { say: "The second call finds an empty account. The thief gets only their own coin.", press: "Run the attack", wait: 6000 },
  ],
  "Catch a spy with physics": [
    { say: "200 photons without a spy. All kept bits agree.", press: "Send 200 new photons", wait: 1800 },
    { say: "Now somebody listens on the line. About a quarter of the kept bits are wrong.", press: "Put a spy", wait: 2200 },
    { say: "Again with new photons. The spy cannot avoid it.", press: "Send 200 new photons", wait: 1800 },
  ],
};
