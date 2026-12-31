/** Maths text for the lessons on contracts, fees, markets, scaling, zero knowledge, bridges and Cosmos. */
const md = String.raw;

export const programs: Record<string, string> = {
  "smart-contracts": md`
## A contract is a function that everyone computes

The state $\sigma$ holds all accounts, with their balances, code and storage. A transaction $T$ moves it one step:

$$ \sigma_{t+1} = \Upsilon(\sigma_t, T) $$

The function must be **deterministic**: the same input gives the same output on every computer. So there is no clock of its own, no web access and no true random number in a contract.

## The escrow as a small machine

The contract above has the states Created, Funded, Released and Refunded. Its behaviour is a table, and everything not in the table is refused:

| State now | Call | Who may call | Next state |
| Created | deposit | buyer | Funded |
| Funded | confirmDelivery | buyer | Released |
| Funded | refund | seller | Refunded |

[proof Money cannot get lost or be paid twice]
We claim that this sentence is always true: **the contract holds the price if the state is Funded, and nothing otherwise**. Such a sentence is called an invariant.

**At the start** the state is Created and the contract is empty. True.

**Each step keeps it true.** deposit brings in the price and moves to Funded. confirmDelivery and refund pay it out and leave Funded. No other step exists.

So it is true for ever. And since no arrow leaves Released or Refunded, the money is paid out at most once.
[/]

## Under the hood: a stack and a counter

Ethereum's virtual machine is a stack of numbers. PUSH puts a number on top, ADD and MUL take two and put back one, SSTORE writes to storage. Each instruction has a price in **gas**.

@stack

[logic Why gas is needed: the halting problem]
Turing proved in 1936 that no program can look at every other program and say whether it will ever stop. So nodes cannot refuse endless programs in advance. Gas solves this in a simple way. Each round of a loop costs at least some fixed amount $c > 0$, and the gas $G$ is limited, so a program can take at most

$$ \text{steps} \le \frac{G}{c} $$

Every program stops, either because it is done or because it has run dry.
[/]

[logic Where a mapping lives]
Storage is one long list with $2^{256}$ places. The balance of the key $k$ in a mapping declared at place $p$ is found at $\text{keccak256}(k \,\|\, p)$. Two entries would clash only if two hashes were equal, which lesson 2 rules out in practice.
[/]

[try Someone adds a function "extend" that the buyer may call in the state Funded and that changes only a deadline. Is the invariant still true?]
Yes. The state stays Funded and the money stays inside, so the sentence is true before and after. The proof needs only one more line. This is what makes invariants useful.
[/]
`,

  "gas-and-fees": md`
## The rule for the base fee

Let $b$ be the base fee, $g$ the gas used by the last block and $g^{*}$ the target, which is half of the limit. The rule EIP-1559 sets

$$ b_{\text{new}} = b \left(1 + \frac{1}{8} \cdot \frac{g - g^{*}}{g^{*}}\right) $$

An empty block gives the factor $\tfrac78$, a full block $\tfrac98$, and a block exactly at the target leaves the fee alone.

[proof The fee can rest only where demand meets the target]
The fee stands still when $b_{\text{new}} = b$. Since $b > 0$, this needs $g = g^{*}$. If the fee is too low, blocks are fuller than the target and it rises. If it is too high, blocks are emptier and it falls. So it always moves towards the price at which people want exactly half a block.
[/]

## How fast can it rise?

With full blocks the fee grows like compound interest, $b_n = b_0 \left(\tfrac98\right)^n$. It doubles after

$$ n = \frac{\ln 2}{\ln 1.125} \approx 5.9 \text{ blocks} $$

which is about 71 seconds. Twenty full blocks, four minutes, multiply it by 10.5. Filling blocks to shut others out therefore becomes very dear, very quickly.

## What you really pay

You name two numbers: the most you pay in total $m$, and the largest tip $t$. Then

$$ \begin{aligned} \text{tip} &= \min(t,\; m - b) \\ \text{fee} &= \text{gas used} \times (b + \text{tip}) \end{aligned} $$

The part with $b$ is destroyed. Only the tip goes to the validator.

[example A payment at a base fee of 20 gwei]
You allow $m = 30$ and $t = 2$. The tip is $\min(2, 10) = 2$, and you pay $21\,000 \times 22 = 462\,000$ gwei. If the base fee jumps to 29, the tip is only $\min(2, 1) = 1$. At 31 the transaction has to wait.
[/]

[logic Why destroy the base fee?]
If the block maker received it, they could fill their own blocks with payments to themselves, at no cost, and push up the fee for all others. Because the base fee is burned, such tricks cost real money.
[/]

[try A full block is followed by an empty one. Is the fee back where it started?]
No. $\tfrac98 \times \tfrac78 = \tfrac{63}{64}$, so it is about 1.6% lower. Percentages up and down do not cancel.
[/]
`,

  "tokens-and-defi": md`
## The price comes out of one equation

The pool holds $x$ ETH and $y$ dollars and keeps $x \cdot y = k$. Someone sells $a$ ETH to it and gets $c$ dollars.

[proof How much you receive]
After the trade the product must be the same:

$$ (x + a)(y - c) = x y $$

Solve for $c$:

$$ c = \frac{y\,a}{x + a} $$

With a trading fee $\phi$, only $a' = (1 - \phi)\,a$ counts in the formula, and the rest stays in the pool as income for its owners.
[/]

For a tiny trade the price is $c/a \to y/x$. This is the **spot price**, the slope of the curve. For a larger trade you get less per ETH, and the loss against the spot price is

$$ \text{impact} = 1 - \frac{x}{x + a} = \frac{a}{x + a} \approx \frac{a}{x} $$

Selling 1% of the pool costs about 1%. Selling as much as the pool holds costs half.

[example 10 ETH into a pool of 100 ETH and 200,000 dollars, fee 0.3%]
$a' = 9.97$ and $c = \dfrac{200000 \times 9.97}{109.97} = 18\,132$ dollars. That is 1,813 per ETH instead of 2,000. Afterwards the spot price is 1,653 dollars.
[/]

[logic Who keeps the price right?]
Nobody tells the pool what the world pays. If ETH costs 2,000 outside and 1,653 here, a trader buys here and sells there until the two are equal. At the outside price $P$ the pool ends up at

$$ x = \sqrt{k / P}, \qquad y = \sqrt{k P} $$

The profit of these traders is paid by the owners of the pool, as the next part shows.
[/]

## The hidden cost of owning a pool

Put 1 ETH and the same value in dollars into a pool, and let the price of ETH change by the factor $r$. Compare with someone who simply kept both.

[proof Impermanent loss]
Let the price start at $P$. The person who holds has $P r + P = P(1 + r)$.

In the pool, $k = 1 \cdot P$. At the new price $Pr$ it holds $x = \sqrt{P / (Pr)} = 1/\sqrt r$ ETH and $y = \sqrt{P \cdot Pr} = P \sqrt r$ dollars. Both parts are worth $P\sqrt r$, together $2P\sqrt r$. The difference as a share is

$$ L(r) = \frac{2\sqrt r}{1 + r} - 1 \le 0 $$

It is never positive, because $1 + r - 2\sqrt r = (1 - \sqrt r)^2 \ge 0$. The owner wins only if the fees are larger than this loss.
[/]

@loss

## When is a loan called in?

A borrower locks collateral of value $C$, of which the share $\theta$ counts, and owes $D$. The health of the loan is

$$ h = \frac{\theta\, C}{D}, \qquad \text{sold off if } h < 1 $$

With 10 ETH at 2,000 dollars, $\theta = 0.8$ and a debt of 12,000 dollars, $h = 16000/12000 = 1.33$. The limit is reached when ETH falls to $12000 / (10 \times 0.8) = 1500$ dollars.

[try The price of ETH doubles. How much does the owner of the pool lose against holding?]
$L(2) = \dfrac{2\sqrt2}{3} - 1 = -5.7\%$. If the price halves, the loss is the same, since $L(r) = L(1/r)$.
[/]
`,

  scaling: md`
## The speed limit of one chain

$$ \text{payments per second} = \frac{\text{block size}}{\text{size of a payment} \times \text{block time}} $$

| Chain | Calculation | Result |
| Bitcoin | $1\,000\,000 / (208.5 \times 600)$ | about 8 per second |
| Ethereum at a limit of 60 million gas | $60\,000\,000 / (21\,000 \times 12)$ | about 238 per second |

These are upper limits for the simplest payments. Trades and contract calls use far more, so real numbers are lower.

## A channel divides the cost

Opening and closing cost two transactions with the fee $F$. For $n$ payments in between, each one costs

$$ \frac{2F}{n} \to 0 $$

[logic Why nobody can close with an old balance]
Each new split comes with a key that **punishes** the older one. If Bala publishes an old state, Asha has some time to answer with this key and takes everything. Cheating has a negative expected value as long as somebody watches the chain.
[/]

## Rollups share one fee

A batch of $n$ payments costs a fixed amount $F$ for the proof and an amount $c$ of data per payment:

$$ \text{cost per payment} = \frac{F}{n} + c $$

| Payments in the batch | With F = 200,000 and c = 100 gas |
| 1 | 200,100 |
| 10 | 20,100 |
| 100 | 2,100 |
| 1,000 | 300 |
| 10,000 | 120 |

For small batches the proof dominates, for large ones the data. This is why cheap data space was so important for Ethereum.

[logic Who must be honest?]
An **optimistic** rollup assumes that a batch is right unless somebody proves a mistake, usually within 7 days. One honest watcher is enough. If each of $n$ watchers fails with probability $p$, the danger is $p^n$. A **zero-knowledge** rollup needs no watcher, because a wrong batch has no valid proof.
[/]

## Checking that data exists without downloading it

A block maker could publish a header and keep part of the data secret. The remedy is a polynomial.

[proof Any half is enough]
Take $k$ pieces of data as the values of a polynomial $f$ at $x = 1, \dots, k$. There is exactly one such polynomial of degree below $k$. Two different ones would have a difference with $k$ zeros but a degree below $k$, which is impossible.

Now publish $2k$ values of $f$. **Any** $k$ of them fix the same polynomial again, so the data can be recovered. Lagrange gives the formula:

$$ f(x) = \sum_{i} y_i \prod_{j \ne i} \frac{x - x_j}{x_i - x_j} \pmod p $$
[/]

@erasure

To make data unrecoverable, a cheat must hide more than half of the pieces. A phone that asks for one random piece then notices with probability above $\tfrac12$. After $s$ questions the cheat escapes with

$$ P(\text{not noticed}) < 2^{-s} $$

With 20 questions that is less than one in a million, whatever the size of the block.

[try A rollup wants to pay at most 150 gas per payment with the numbers above. How large must a batch be?]
$200000 / n + 100 \le 150$ gives $n \ge 4000$ payments.
[/]
`,

  "zero-knowledge": md`
A proof of this kind must have three properties. Here they are, shown for the Schnorr protocol from the demo.

Everybody knows $p$, $q$, $g$ and $y = g^x \bmod p$. Only Peggy knows $x$. She sends $t = g^r$, gets the question $c$, and answers $s = r + cx \bmod q$. Victor accepts if $g^s = t \cdot y^c$.

[proof 1. Complete: an honest Peggy always passes]
$$ g^s = g^{r + cx} = g^r \cdot (g^x)^c = t \cdot y^c $$
[/]

[proof 2. Sound: whoever passes must know x]
Suppose somebody can answer two different questions $c_1 \ne c_2$ for the **same** $t$. Then $g^{s_1} = t\,y^{c_1}$ and $g^{s_2} = t\,y^{c_2}$. Divide the two:

$$ g^{s_1 - s_2} = y^{c_1 - c_2} \;\Rightarrow\; x = \frac{s_1 - s_2}{c_1 - c_2} \pmod q $$

So this person can compute $x$, which means that they know it. Whoever does not know it can prepare for at most one question out of $q$, and gets caught with probability $1 - \tfrac1q$.
[/]

[proof 3. Zero knowledge: Victor learns nothing]
Victor could have made the whole conversation **alone**. He picks $s$ and $c$ first and then works out the matching start:

$$ t = g^s \cdot y^{-c} $$

The three numbers $(t, c, s)$ pass the check and look exactly like a real conversation. What you can make alone cannot teach you anything. A real proof convinces only because $c$ came **after** $t$.
[/]

[example With the small numbers of the demo]
Take $p = 2039$, $q = 1019$, $g = 4$, $x = 357$ and $r = 500$. Then $y = 710$ and $t = 277$. For $c = 88$ the answer is $s = 500 + 88 \cdot 357 \bmod 1019 = 327$. Check: $4^{327}$ and $277 \cdot 710^{88}$ are both $1027$ modulo $2039$.

If Peggy makes the mistake of using $t = 277$ again, with $c = 200$ and $s = 570$, Victor computes $(327 - 570)/(88 - 200) \equiv 357 \pmod{1019}$ and has her secret.
[/]

## Without a questioner

On a blockchain nobody sits there to ask. The Fiat and Shamir trick lets a hash ask the question:

$$ c = H(g \,\|\, y \,\|\, t \,\|\, \text{message}) $$

Peggy cannot choose $t$ to fit a wanted $c$, since the hash cannot be steered. With a message inside, this proof **is** a digital signature.

## How a short proof can cover a long computation

Modern systems turn "I ran this program correctly" into "these two polynomials are equal". And equality of polynomials can be checked at a single random point.

[proof Different polynomials rarely meet]
Let $A \ne B$ have a degree of at most $d$. Then $A - B$ is not zero and has at most $d$ zeros. For a random point $z$ out of a field with $|F|$ numbers:

$$ P\big(A(z) = B(z)\big) \le \frac{d}{|F|} $$

With $d = 2^{20}$, about a million steps, and $|F| \approx 2^{254}$, a false claim survives with a chance of $2^{-234}$. One check in place of a million.
[/]

[try In the cave, how many rounds bring a bluffer's chance below one in a billion?]
$2^{-n} < 10^{-9}$ gives $n > 9 / \log_{10} 2 = 29.9$, so 30 rounds.
[/]
`,

  interoperability: md`
## The two time limits

Alice locks on chain A until the time $t_A$, Bala locks on chain B until $t_B$. Let $\Delta$ be the longest time that a transaction may need to be confirmed. The swap is safe for Bala if

$$ t_A \ge t_B + \Delta $$

[proof Every way it can end]
**Alice never claims.** Nobody learns the secret. Both locks run out and both get their coins back.

**Alice claims on B at some time before the limit.** The secret is now public. Bala still has at least $t_A - t_B \ge \Delta$ to use it on A, which is enough by definition. Both are paid.

There is no third case, because the hash cannot be opened without the secret. If the limits were turned round, Alice could wait until her own lock on A has run out, take that back, and still claim on B. She would have both.
[/]

[logic The price of waiting]
The swap is atomic, but not perfectly fair. Alice alone decides at the end whether it happens. If the price moves in her favour she claims, and if not she lets it lapse. She holds a free option, and Bala's coins are frozen meanwhile. Short time limits and small deposits reduce this.
[/]

## How safe is a bridge with several keys?

A bridge needs $m$ of $n$ keys. If each key is stolen with probability $p$, independently, the thief succeeds with

$$ P = \sum_{k=m}^{n} \binom{n}{k}\, p^k (1-p)^{n-k} $$

| Keys needed | p = 5% | p = 20% |
| 1 of 1 | 5% | 20% |
| 2 of 3 | 0.73% | 10.4% |
| 5 of 9 | 0.0033% | 2.0% |

On paper, 5 of 9 is about 1,500 times safer than a single key. In the Ronin case, four of the nine keys belonged to one company, and it had also been given the right to sign with a fifth. For the thief it was close to **one** key. The word "independently" decides everything, as in lesson 1.

## A bridge that trusts no committee

If chain B can check the signatures of the validators of chain A by itself, it needs no middleman. It stores the validators of A, accepts a header only if more than two thirds of their voting power has signed, and then checks every message with a Merkle proof against that header. This is a light client inside a chain, and it is how Cosmos connects its chains. The next lesson shows it.

[try Compute the value for 2 of 3 keys and p = 10%.]
$3 (0.1)^2 (0.9) + (0.1)^3 = 0.027 + 0.001 = 2.8\%$.
[/]
`,

  cosmos: md`
## 1. When is a block final?

Each validator $i$ has a voting power $v_i$, equal to the ATOM staked with it, and $V = \sum v_i$. A block is committed when the precommits for it satisfy

$$ \sum_{i \in \text{signed}} v_i > \tfrac23 V $$

[proof Two different blocks at one height need one third of cheats]
Suppose two blocks were committed in the same round, by the groups $A$ and $B$. Then

$$ v(A \cap B) \ge v(A) + v(B) - V > \tfrac13 V $$

All in the overlap signed twice, which honest validators never do. So with less than one third of cheats it cannot happen in one round.

**In different rounds**, the lock helps. Whoever precommits a block is locked on it and votes for nothing else, unless they see more than two thirds of prevotes for another block in a later round. Among the first group of more than $\tfrac23$, more than $\tfrac13$ are honest and locked. The others together have less than $\tfrac23$, so the prevotes for another block can never come together.
[/]

[logic Stop rather than split]
If one third or more is silent, no block gets its votes and the chain **stops**. Bitcoin would go on and might later take blocks back. Cosmos chooses safety over progress. That is why a payment there is final after one block, a few seconds, and not after six.
[/]

## 2. Whose turn is it?

There is no lottery. Each validator has a priority $A_i$, starting at 0. In every round:

$$ \begin{aligned} A_i &\leftarrow A_i + v_i \quad \text{for all } i \\ \text{proposer} &= \text{the one with the largest } A_i \\ A_{\text{proposer}} &\leftarrow A_{\text{proposer}} - V \end{aligned} $$

[proof Over V rounds, everyone gets exactly their share]
Each round adds $\sum v_i = V$ in total and takes $V$ away, so the priorities always add up to 0.

No priority ever falls to $-V$. The one who is chosen has the largest value, which is above 0 just before $V$ is taken away. All others only grow.

After $V$ rounds, validator $i$ has gained $V \cdot v_i$ and paid $V$ for each of its $c_i$ turns:

$$ A_i = V v_i - V c_i = V (v_i - c_i) $$

This is a multiple of $V$ and larger than $-V$, so it is 0 or more. Numbers that are all 0 or more and add up to 0 are all 0. Hence $c_i = v_i$, and the pattern starts again.
[/]

[example Powers 1 and 3]
Run the rule by hand with $V = 4$ and you get the order 2, 1, 2, 2, then the same again. Validator 2 has three turns out of four, spread out evenly and known in advance to everyone.
[/]

## 3. The interest rate finds its own level

The Cosmos Hub wants $67\%$ of all ATOM to be staked. Let $B$ be the share that is staked. The inflation $i$ moves in each block by

$$ \Delta i = \left(1 - \frac{B}{0.67}\right) \times \frac{0.13}{\text{blocks per year}} $$

and is kept between a floor and a ceiling. Too little stake makes new coins flow faster, so staking pays more. Too much stake does the opposite. The yearly reward of a staker is about

$$ \text{reward} \approx \frac{i}{B}\,(1 - \text{tax})(1 - \text{commission}) $$

[example With round numbers]
At $i = 10\%$, $B = 60\%$, a community tax of 2% and a commission of 5%, the reward is $\frac{0.10}{0.60} \times 0.98 \times 0.95 = 15.5\%$. This is not a gain in wealth of 15.5%, because the supply itself grows by 10%. Whoever does not stake loses share.
[/]

## 4. Why a transfer between chains cannot create coins

When ATOM moves from the Hub to another chain, the Hub locks it in an escrow account and the other chain makes the same number of vouchers.

[proof Vouchers are always covered]
Let $E$ be the coins in escrow, $M$ the vouchers that exist and $F$ the coins in packets on the way. We claim that always

$$ E = M + F $$

**Send:** $E$ and $F$ both grow by $a$. **Receive:** $F$ falls and $M$ grows by $a$. **Send back:** $M$ falls and $F$ grows, then $F$ and $E$ both fall on arrival. **Timeout:** $F$ and $E$ both fall, and the sender has the coins again. Every step keeps the equation, so no voucher is ever without its coin.

Two rules guard the steps. A packet is accepted only with a Merkle proof that the other chain stored it. And a receipt with its number is written down, so that it is accepted **once**.
[/]

The name of a voucher is a hash of the path it came by, so that ATOM arriving on two different roads cannot be mixed up:

$$ \text{ibc/} \,\|\, H(\text{path} \,\|\, \text{/uatom}) $$

## 5. Why it takes 21 days to leave

A light client remembers an old set of validators and believes new headers that they sign. If those validators could take their stake home at once, they could later sign a false past without any risk. So the time that a client trusts a header must be shorter than the time that the stake stays punishable:

$$ t_{\text{trust}} < t_{\text{unbonding}} = 21 \text{ days} $$

[try Four validators have the powers 40, 30, 20 and 10. Which single one can stop the chain by switching off?]
A commit needs more than 66.7. Without the first only 60 are left, so the chain stops. Without the second 70 are left, which is just enough. A single validator above one third is a danger even without bad intentions.
[/]
`,
};
