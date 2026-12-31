/** Maths text for the last lessons, and the list of all formulas. */
const md = String.raw;

export const use: Record<string, string> = {
  types: md`
## The decision as a formula of logic

Write W for "several parties write", D for "they do not trust each other", M for "no middleman is always there and trusted by all", and S for "a shared state must be stored at all". Then

$$ \text{blockchain useful} \iff S \land W \land D \land M $$

One missing part makes the whole statement false. This is why the honest answer is so often "a database will do". Only after this does the second question come: if everybody may write, the chain is public. If the writers are known, it is a consortium, or private.

## Endorsement: who must sign in Fabric

A policy is also a formula. Let $A, B, C$ mean "this organisation has signed". The rule "A, and one of B or C" is

$$ A \land (B \lor C) $$

[example How hard is it to cheat this policy?]
If each organisation is taken over with probability $p = 5\%$, independently, a false transaction passes with

$$ p\,\big(1 - (1-p)^2\big) = 0.05 \times 0.0975 = 0.49\% $$

For "any one signs" it would be $1 - 0.95^3 = 14.3\%$, and for "all three sign" $0.0125\%$. But with "all three", one organisation that is offline stops everything. Every policy weighs safety against availability.
[/]

[logic How Fabric notices a conflict]
Fabric runs a transaction first and orders it later. It notes the **version** of everything it has read. When the block is written, each version is compared. If someone else has changed the value in between, the transaction is marked as invalid. Of two transactions that spend the same balance, only the first in the block survives.
[/]

## How many machines?

| The members may | Machines needed to survive f faults | For f = 1 |
| Crash only | $2f + 1$ | 3 |
| Lie as well | $3f + 1$ | 4 |

[try Five companies want to survive one that lies. The policy asks for signatures of 3 of 5, with p = 5% each. How often does a false one pass?]
$\sum_{k=3}^{5} \binom5k 0.05^k\, 0.95^{5-k} = 0.12\%$, and with $5 \ge 3 \cdot 1 + 1$ there are enough members to order the blocks as well.
[/]
`,

  security: md`
## The vault, looked at as a sentence

Let $c_i$ be the credit of the user $i$ in the books and $B$ the money in the vault. The vault is sound as long as

$$ B \ge \sum_i c_i $$

[proof Why the order of two lines decides]
Let the attacker have the credit $c$.

**Wrong order: pay, then update.** At the moment of payment $B$ has already fallen by $c$ but the books still show $c$. The sentence is **false** just when control passes to a stranger. The stranger calls again, passes the check again, and is paid again. The loop goes on until the vault cannot pay any more, so the loss is

$$ c \cdot \left\lfloor \frac{B}{c} \right\rfloor $$

**Right order: update, then pay.** The books are set to 0 first, so the sentence is true when control passes on. A second call finds no credit and is refused. Whatever the stranger does, the sentence holds.
[/]

**Rule:** make every invariant true before you call anyone else.

## Numbers that run over the edge

The virtual machine calculates modulo $2^{256}$. So $0 - 1$ is not minus one but the largest number there is:

$$ 0 - 1 \equiv 2^{256} - 1 \approx 1.16 \times 10^{77} $$

A thief with a balance of 0 could "pay" 1 and become rich beyond measure. Since version 0.8 Solidity checks this and stops. Older contracts, and code marked as unchecked, do not.

## Why a median beats an average

Five sources report a price: 100, 101, 99, 100, and one liar says 10,000.

$$ \text{average} = 2080, \qquad \text{median} = 100 $$

[proof A minority cannot move the median outside the honest values]
Let there be $n$ reports and fewer than $n/2$ lies. If the median were above all honest reports, then at least half of all reports would lie at or above it, and all of these would be lies. That contradicts "fewer than half". The same holds below.
[/]

## Averages over time

To move a price that is averaged over $n$ blocks by the share $\delta$, an attacker who controls one block must move that block's price by $n\delta$. For $n = 100$ and $\delta = 10\%$, that is a factor of 11, which costs a fortune in a deep pool.

[try A vault holds 100 ETH in total. The attacker puts in 7 of their own and has the faulty contract. How much can they take out?]
$B = 107$ and $c = 7$, so $\lfloor 107/7 \rfloor = 15$ withdrawals, together 105 ETH. Of these, 98 belong to others.
[/]
`,

  quantum: md`
## A bit that is both

A classical bit is 0 or 1. A quantum bit is described by two numbers:

$$ |\psi\rangle = \alpha |0\rangle + \beta |1\rangle, \quad |\alpha|^2 + |\beta|^2 = 1 $$

If you measure it, you get 0 with probability $|\alpha|^2$ and 1 with $|\beta|^2$, and what you had before is gone.

## Grover: a search in the square root of the time

[proof A rotation in small steps]
One of $N$ places holds the answer. Start with all places equally likely. The part that points to the answer is $\sin\theta = 1/\sqrt N$. Each step of Grover's algorithm turns the state by $2\theta$ towards the answer. After $k$ steps the angle is $(2k+1)\theta$, and the chance to measure the answer is

$$ \sin^2\big((2k+1)\theta\big) $$

This is close to 1 when the angle reaches $\pi/2$. With $\theta \approx 1/\sqrt N$ that takes

$$ k \approx \frac{\pi}{4}\sqrt N $$
[/]

For SHA-256 that would be about $2.7 \times 10^{38}$ steps **one after the other**. It cannot be shared out well: with $m$ machines it is only $\sqrt m$ times faster. This is why hashes stay safe.

## Shor: finding a hidden rhythm

Breaking a signature means finding $d$ in $Q = dG$. Look at the function

$$ f(a, b) = aG + bQ $$

[proof The secret is a period of f]
Add $d$ to $a$ and take 1 from $b$:

$$ f(a + d,\, b - 1) = aG + dG + bQ - Q = f(a, b) $$

because $dG = Q$. So $f$ repeats itself in the direction $(d, -1)$. A quantum computer can evaluate $f$ on all inputs in one superposition, and the quantum Fourier transform makes the hidden period visible.
[/]

The number of steps grows only like a **power** of the key length, not exponentially. Longer keys would not help for long. New mathematics is needed.

| Attack | Ordinary computer | Quantum computer |
| Find a private key, 256-bit curve | about $2^{128}$ | some power of 256 |
| Invert SHA-256 | about $2^{256}$ | about $2^{128}$ |

[logic A signature made only of hashes]
Lamport's idea from 1979 needs no curve. For each of the 256 bits of the message hash, choose two secret random numbers, and publish the hashes of all 512. To sign, reveal one of the two for every bit. Checking is hashing. The price is the size: the signature takes $256 \times 32 = 8192$ bytes, and each key can be used only once. SLH-DSA is a much refined relative.
[/]

## Why the spy leaves 25% errors

[proof Counting the cases in BB84]
Look only at the bits that are kept, where Asha and Bala used the same basis. The spy guesses the basis:

- With probability $\tfrac12$ the guess is right. The photon passes unchanged. No error.
- With probability $\tfrac12$ it is wrong. The photon leaves in the wrong basis, and Bala's result is then random, so it is wrong half of the time.

$$ P(\text{error}) = \tfrac12 \cdot 0 + \tfrac12 \cdot \tfrac12 = \tfrac14 $$
[/]

If they compare $n$ of their bits, the spy stays hidden with probability $\left(\tfrac34\right)^n$. After 20 bits that is 0.3%, after 50 bits less than one in a million.

[proof Why the spy cannot simply make a copy]
Suppose a machine could copy any state: $|\psi\rangle|0\rangle \to |\psi\rangle|\psi\rangle$ and $|\varphi\rangle|0\rangle \to |\varphi\rangle|\varphi\rangle$. Quantum steps never change the overlap of two states, so the overlap $u = \langle\psi|\varphi\rangle$ must satisfy

$$ u = u^2 \;\Rightarrow\; u = 0 \text{ or } u = 1 $$

So only states that are equal or completely different can be copied by one machine. The four states of BB84 are neither.
[/]

## How much noise is allowed?

Real lines have errors even without a spy. With an error rate $e$ and the entropy $h$, the part of the bits that can be turned into a secret key is

$$ \begin{aligned} R &= 1 - 2h(e) \\ h(e) &= -e\log_2 e - (1-e)\log_2(1-e) \end{aligned} $$

At $e = 1\%$ this is 84%, at 5% it is 43%, and at about **11%** it reaches zero. Above that the key must be thrown away. A spy on every photon causes 25%, far beyond the limit.

[try They compare 10 bits. How likely is a full spy to stay hidden?]
$(3/4)^{10} = 5.6\%$. Ten bits are not enough. Use at least 50.
[/]
`,

  applications: md`
## A million records for the price of one

Putting each record on a chain is too dear. Put the records of an hour into a Merkle tree and write only the root. With $n$ records and the fee $F$ for one transaction:

$$ \text{cost per record} = \frac{F}{n}, \quad \text{proof} = 32\lceil\log_2 n\rceil \text{ bytes} $$

A million sensor readings cost one fee, and each can still be proved with 640 bytes.

[logic Why a hash of a phone number protects nothing]
"We store only the hash" sounds safe. But there are only $10^{10}$ phone numbers with ten digits. At $10^9$ hashes per second, an ordinary graphics card tries **all** of them in 10 seconds.

What counts is not the length of the hash but the number of possible inputs. Add a secret random number of 128 bits, the salt, and the search grows by the factor $2^{128}$. Keep the salt off the chain. If you delete it, the hash can no longer be tied to the person.
[/]

## How many samples does an inspector need?

A share $f$ of all parcels has been tampered with. The inspector opens $s$ of them at random. The chance to find at least one is

$$ P = 1 - (1 - f)^s \;\Rightarrow\; s = \frac{\ln(1 - P)}{\ln(1 - f)} $$

For $f = 1\%$ and $P = 95\%$, $s = 299$, whether there are ten thousand parcels or ten million.

## Can sensors vote on the truth?

Three sensors watch the same place, and each is wrong with probability 5%. Two or more are wrong together with

$$ 3 (0.05)^2 (0.95) + (0.05)^3 = 0.73\% $$

Seven times better than one. As always, this needs independent errors. If all three come from the same faulty series, nothing is gained. A blockchain can store such votes, but it cannot make the sensors independent.

[try A university puts the hash of each degree on a chain. Name, date and grade are inside. Can a stranger find out a student's grade?]
Yes, if name and date are known. There are perhaps 50 possible grades, so 50 hashes are enough to try. A random salt, printed only on the certificate, solves the problem.
[/]
`,

  "build-in-python": md`
## How much work does the program do?

With $n$ blocks, $m$ payments in each, and $z$ zeros at the start of the hash:

| Step | Work |
| Mine one block | about $16^z$ hashes |
| Check the whole chain | $n$ hashes, plus $n \cdot m$ additions |
| Work out one balance | $n \cdot m$ additions |

Making is dear and checking is cheap. The ratio for one block is $16^z : 1$. Everything in proof of work rests on this imbalance.
`,

  glossary: md`
## All formulas on one page

| What | Formula | Lesson |
| Tries until a collision | $q \approx 1.18\sqrt{2^n}$ | 2 |
| Public key | $Q = dG$ | 3 |
| Signature | $s = k^{-1}(z + rd) \bmod n$ | 3 |
| Length of a Merkle proof | $\lceil \log_2 n \rceil$ hashes | 4 |
| Tries for one block | $2^{256}/(T+1)$ | 5 |
| Bitcoin supply | $210\,000 \cdot 50 \cdot \sum 2^{-i} = 21$ million | 8 |
| New state after a payment | $(S \setminus I) \cup O$ | 9 |
| Chance of a fork | $1 - e^{-\tau/T}$ | 10 |
| New target | $T \cdot \text{real time} / \text{planned time}$ | 11 |
| Catching up from z behind | $(q/p)^z$ | 12 |
| Overlap of two votes of 2/3 | $\ge \tfrac13 S$ | 13 |
| Nodes to survive f liars | $n \ge 3f + 1$ | 14 |
| Next base fee | $b\,(1 + \tfrac18 \cdot \tfrac{g - g^*}{g^*})$ | 16 |
| Trade with a pool | $c = \dfrac{ya}{x + a}$ | 17 |
| Loss of a pool owner | $\dfrac{2\sqrt r}{1 + r} - 1$ | 17 |
| Rollup cost | $F/n + c$ | 18 |
| Schnorr check | $g^s = t \cdot y^c$ | 19 |
| Safe swap | $t_A \ge t_B + \Delta$ | 20 |
| Vouchers in Cosmos | $E = M + F$ | 21 |
| Grover's search | $\tfrac{\pi}{4}\sqrt N$ | 24 |

## Signs used in this course

| Sign | Meaning |
| $a \equiv b \pmod p$ | a and b leave the same remainder when divided by p |
| $x \,\|\, y$ | x and y written one after the other |
| $\lceil x \rceil$, $\lfloor x \rfloor$ | Rounded up, rounded down |
| $\binom{n}{k}$ | The number of ways to choose k things out of n |
| $\sum$, $\prod$ | Add up all, multiply all |
| $\in$, $\cup$, $\cap$, $\setminus$ | Is in, either of, both of, without |
| $\land$, $\lor$, $\lnot$ | And, or, not |
| $e^{x}$, $\ln x$ | Growth at a constant rate, and its reverse |
`,
};
