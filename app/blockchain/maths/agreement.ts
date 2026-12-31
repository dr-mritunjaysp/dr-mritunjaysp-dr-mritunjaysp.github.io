/** Maths text for lessons 10 to 14. */
const md = String.raw;

export const agreement: Record<string, string> = {
  network: md`
## Why gossip is so fast

Let every node pass the news to $d$ neighbours. One of them is where it came from, so each hop reaches up to $d - 1$ new nodes. After $k$ hops about $(d-1)^k$ nodes know it. To reach $n$ nodes you need

$$ k \approx \frac{\ln n}{\ln (d-1)} $$

[example Twenty thousand nodes with 8 neighbours each]
$k \approx \ln 20000 / \ln 7 = 9.90 / 1.95 \approx 5.1$, so about 6 hops. For a network a hundred times larger, only about 2 or 3 more hops are needed. Growth multiplies, so distance adds.
[/]

## How often do two blocks appear together?

Blocks arrive at random, one per $T$ seconds on average. A new block needs $\tau$ seconds to reach the other miners. A fork begins if somebody finds another block in this gap. For such random arrivals the chance is

$$ P(\text{fork}) \approx 1 - e^{-\tau/T} $$

| Time between blocks T | Delay of 2 s | Delay of 10 s |
| 600 s | 0.33% | 1.65% |
| 60 s | 3.3% | 15% |
| 12 s | 15% | 57% |

[logic The real reason why Bitcoin blocks are slow]
Ten minutes is not weakness of the machines. The table shows what happens if $T$ comes near $\tau$: forks become common, honest work is wasted, and an attacker who never forks against themselves gains an advantage. Fast chains solve this by naming one block maker for each moment instead of holding a race.
[/]

## Being surrounded

If a share $a$ of all addresses belongs to an attacker, and you pick $c$ connections at random, then all of them are hostile with probability

$$ P(\text{eclipse}) = a^{c} $$

With $c = 8$: for $a = 20\%$ it is about 1 in 390,000, for $a = 50\%$ it is 1 in 256, and for $a = 80\%$ it is 17%. A few more connections help greatly, since the exponent does the work.

[try A chain has blocks every 5 seconds and a delay of 1 second. How many blocks meet a rival?]
$1 - e^{-1/5} = 18\%$. Almost one block in five would be in a race.
[/]
`,

  "proof-of-work": md`
## Waiting for a block

The whole network tries $h$ hashes per second and each wins with probability $p$. Wins arrive at the rate $\lambda = hp$. Such arrivals form a **Poisson process**, and the waiting time $t$ follows

$$ P(\text{wait} > t) = e^{-\lambda t}, \qquad \text{mean} = \frac1\lambda $$

With a mean of 10 minutes, a wait of more than 20 minutes has the chance $e^{-2} = 13.5\%$, and more than an hour $e^{-6} = 0.25\%$. That still happens about 130 times a year.

@waiting

## Your share of power is your share of blocks

[proof A race of random waits]
Miner $i$ alone would find blocks at the rate $\lambda_i$. Miner $i$ wins at time $t$ if their block arrives then and all others are still waiting. Add up over all times:

$$ \int_0^\infty \lambda_i\, e^{-\lambda_i t} \prod_{j \ne i} e^{-\lambda_j t}\, dt = \frac{\lambda_i}{\sum_j \lambda_j} $$

So the chance to win is exactly the share of the hash power. Two miners who join gain nothing from it, and one who splits into a hundred names gains nothing either.
[/]

## Keeping the rhythm

After every 2,016 blocks each node compares the real time with the planned two weeks and sets a new target:

$$ T_{\text{new}} = T_{\text{old}} \times \frac{\text{real time}}{2016 \times 600\text{ s}} $$

The factor is never allowed below $\tfrac14$ or above $4$. If the hash power doubles, blocks take 5 minutes, the factor becomes $\tfrac12$, the target halves, and blocks take 10 minutes again.

## Reading hash power from the difficulty

$$ \text{hash rate} \approx \frac{D \cdot 2^{32}}{600 \text{ s}} $$

[example Energy, with round numbers]
Take a difficulty of $1.2 \times 10^{14}$, near its size in 2025 and 2026. One block then takes about $5.2 \times 10^{23}$ hashes, which is 860 million million million per second. If the machines need 17 joules for a million million hashes, that is

$$ \frac{5.2 \times 10^{23}}{10^{12}} \times 17 \text{ J} \approx 2.4 \text{ GWh per block} $$

or about 128 TWh a year. The 17 joules are an assumption for good machines. Older ones need more, so real estimates differ widely.
[/]

[logic Why pools exist]
A miner with 0.1% of the power finds about 53 blocks a year, but the spread is $\sqrt{53} \approx 7$ blocks, and a week with no block at all has a chance of $e^{-1.008} \approx 36\%$. The bills come every month. A pool does not raise the average income. It lowers the risk.
[/]

[try The hash power suddenly falls to one third. How long does a block take, and what is the next factor?]
Blocks take $10 \times 3 = 30$ minutes. If the whole period of 2,016 blocks was mined like this, the factor is 3, which is inside the limits, so the next period is back at 10 minutes. But the slow period lasts six weeks instead of two.
[/]
`,

  "attack-51": md`
The table that shops use can be worked out with school algebra. There are two parts: how to catch up, and how far ahead the thief already is.

## Part 1. Catching up from z blocks behind

The next block belongs to the attacker with probability $q$ and to the honest miners with probability $p = 1 - q$. Let $a_z$ be the chance to ever catch up from $z$ blocks behind.

[proof The gambler's ruin]
Look one block ahead. Either the gap grows or it shrinks:

$$ a_z = p\,a_{z+1} + q\,a_{z-1}, \qquad a_0 = 1 $$

Try $a_z = x^z$. Dividing by $x^{z-1}$ leaves $p x^2 - x + q = 0$, with the two solutions $x = 1$ and $x = q/p$. The chance must go to zero for a huge gap if $q < p$, so the first solution drops out:

$$ a_z = \left(\frac{q}{p}\right)^{z} \text{ if } q < p, \qquad a_z = 1 \text{ if } q \ge p $$
[/]

With 30% of the power, $q/p = 3/7$, and catching up from 6 behind has a chance of 0.6%. With half of the power or more it is certain. This is the origin of the number 51%.

## Part 2. The head start

While the shop waits for $z$ blocks, the thief is mining too. The chance that they find exactly $m$ blocks in this time is

$$ P(m) = \binom{m+z-1}{m}\, p^z q^m $$

(the last of the $m + z$ blocks must be honest, and the thief's $m$ may lie anywhere among the others). They are then $z - m$ behind. Putting both parts together:

$$ P_{\text{attack}} = 1 - \sum_{m=0}^{z} P(m)\left(1 - \left(\tfrac{q}{p}\right)^{z-m}\right) $$

| Attacker's share q | 1 block | 2 blocks | 3 blocks | 6 blocks | 10 blocks |
| 10% | 20% | 5.6% | 1.7% | 0.059% | 0.0008% |
| 20% | 40% | 21% | 12% | 2.3% | 0.32% |
| 30% | 60% | 43% | 33% | 16% | 6.5% |
| 40% | 80% | 70% | 63% | 49% | 37% |

[logic How this differs from the 2008 paper]
Nakamoto replaced $P(m)$ by a Poisson distribution, as if the honest miners took exactly the average time. For $q = 10\%$ and 6 blocks the paper's formula gives 0.024% and the exact count 0.059%. Both fall quickly, but the exact one is a little less kind to the shop.
[/]

## When does an attack pay?

An attack with the chance $P$ on goods worth $V$ makes sense only if $P \cdot V$ is more than the mining income that is lost when it fails. So **wait longer for larger sums**. Six blocks is a custom, not a law of nature.

[logic Selfish mining: a cheat below 50%]
A miner can hide new blocks and publish them just when others have caught up, so that others waste work. Eyal and Sirer showed in 2013 that this pays above the share

$$ q > \frac{1 - \gamma}{3 - 2\gamma} $$

where $\gamma$ is the part of honest miners who build on the cheat's block in a tie. For $\gamma = 0$ the limit is $\tfrac13$, and for $\gamma = \tfrac12$ it is $\tfrac14$. "Safe up to 50%" is therefore too simple.
[/]

[try A shop faces an attacker with 20% and accepts a risk of at most 1%. Are 6 blocks enough?]
No. The table says 2.3% for 6 blocks. With the slider of the demo above you find that 8 blocks are the first with a risk below 1%.
[/]
`,

  "proof-of-stake": md`
## Who is chosen?

With the stakes $s_1, s_2, \dots$ and the total $S$, validator $i$ proposes the next block with probability

$$ P(i) = \frac{s_i}{S} $$

[logic Splitting up does not help]
Cut your stake into $k$ parts under $k$ names. Your chance is $k \cdot \frac{s/k}{S} = \frac{s}{S}$, the same as before. This one line is the reason why stake can be counted and computers cannot.
[/]

[example One validator on Ethereum]
Take 32 ETH out of 35 million staked. There are $7200 \times 365 = 2\,628\,000$ slots a year, so one validator proposes about

$$ \frac{32}{35\,000\,000} \times 2\,628\,000 \approx 2.4 \text{ blocks a year} $$
[/]

## Why two thirds?

[proof Two final blocks need one third of cheats]
A block is final once validators with at least $\tfrac23 S$ have voted for it. Suppose two conflicting blocks are both final, with the voters $A$ and $B$. All of them together cannot be more than $S$, so

$$ |A \cap B| \ge \tfrac23 S + \tfrac23 S - S = \tfrac13 S $$

At least one third of all stake has signed **both**. Honest validators never do that, so all of these are cheats, and their two signatures prove it. This is called **accountable safety**: the chain can still be broken, but the culprits are known by name and lose their coins.
[/]

With 35 million ETH staked, at least 11.7 million ETH would be destroyed in such an attack.

Ethereum's rule for a guilty pair of votes, each going from a source checkpoint $s$ to a target $t$, is short. A validator may not sign two different votes with

$$ t_1 = t_2 \quad\text{or}\quad s_1 < s_2 < t_2 < t_1 $$

The first is voting twice. The second is surrounding an older vote.

## What do validators earn?

The income falls when more people join. On Ethereum it falls with the square root of the total stake $S$, measured in gwei:

$$ \text{base reward} = \frac{64 \times 10^9}{\sqrt{S}} \text{ gwei per ETH and epoch} $$

[example At 35 million ETH]
$S = 3.5 \times 10^{16}$ gwei and $\sqrt S \approx 1.87 \times 10^8$, so the base reward is about 342 gwei per ETH and epoch. There are 82,125 epochs in a year, which makes 0.028 ETH, or at most **2.8% a year** before tips. With four times as much stake it would be half of that.
[/]

## Small committees are safe too

Not everyone votes in every slot. Suppose one third of the stake is bad and a committee of 128 is drawn at random. The chance that two thirds or more of the seats are bad is

$$ \sum_{k=86}^{128} \binom{128}{k} \left(\tfrac13\right)^k \left(\tfrac23\right)^{128-k} \approx 2^{-47} $$

At one draw every 12 seconds that is less than once in 50 million years. Random choice turns a small group into a fair picture of the whole.

[try Validators with 30% of the stake go offline. Can blocks still become final? And with 40%?]
With 30% offline, 70% can vote, which is more than $\tfrac23$. Yes. With 40% offline only 60% are left and nothing becomes final. Ethereum then slowly reduces the stake of those who are absent, until the others hold two thirds again.
[/]
`,

  "byzantine-agreement": md`
## Where 3f + 1 comes from

Let there be $n$ nodes, of which up to $f$ may lie or be silent. A decision needs the votes of a **quorum** of $Q$ nodes. Two wishes pull in opposite directions.

[proof Two inequalities, one answer]
**Never get stuck.** The $f$ bad nodes may stay silent for ever, so a quorum must be possible without them:

$$ Q \le n - f $$

**Never disagree.** Two quorums overlap in at least $2Q - n$ nodes. Up to $f$ of these may vote both ways. At least one honest node must be in the overlap, since it will not vote for two different things:

$$ 2Q - n \ge f + 1 $$

Put the first into the second: $2(n - f) - n \ge f + 1$, and so

$$ n \ge 3f + 1 $$
[/]

| Nodes n | Bad nodes f | Quorum Q | Messages for one decision |
| 4 | 1 | 3 | 24 |
| 7 | 2 | 5 | 84 |
| 10 | 3 | 7 | 180 |
| 100 | 33 | 67 | 19,800 |

## Counting the messages

In PBFT the leader tells $n - 1$ nodes. These $n - 1$ then each tell $n - 1$ others. Finally all $n$ tell $n - 1$ others:

$$ (n-1) + (n-1)^2 + n(n-1) = 2n(n-1) $$

Ten times more nodes mean a hundred times more messages. HotStuff lets the leader collect the votes and send them out as one certificate, which brings the count down to a multiple of $n$.

[logic Why three nodes can never do it]
Asha, Bala and Chitra must agree on "attack" or "wait". Asha says "attack" to both. Chitra tells Bala: "Asha told me to wait." Bala now hears two stories. Is Asha the liar, or Chitra? Both cases look **exactly the same** to him, so no rule can give the right answer in both. With a fourth honest voice the majority settles it.

With signatures, Chitra could not fake Asha's words. But then a lying Asha could still sign two different orders, and if messages may also be late, $3f + 1$ is needed again.
[/]

[logic If nodes only crash and never lie]
Then the overlap needs just one node, $2Q - n \ge 1$, and together with $Q \le n - f$ this gives $n \ge 2f + 1$. This is the rule of Raft. Trust in the members saves $f$ machines.
[/]

[logic A limit that no protocol can pass]
Fischer, Lynch and Paterson proved in 1985 that if messages may be delayed without any limit, no fixed (not random) protocol can **always** reach a decision, even if only one node may crash. Real systems accept this. PBFT never gives two answers, however late the messages are, but it only moves on when they arrive within a reasonable time.
[/]

[try A hospital network has 12 nodes. How many liars does it survive, and how large is the quorum?]
$f = \lfloor (12 - 1)/3 \rfloor = 3$. The quorum must satisfy $2Q - 12 \ge 4$, so $Q = 8$. A twelfth node costs money but does not raise $f$. Ten would do.
[/]
`,
};
