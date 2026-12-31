/** Maths text for lessons 5 to 9. */
const md = String.raw;

export const building: Record<string, string> = {
  block: md`
## The header, byte by byte

What a Bitcoin miner hashes is always 80 bytes long, however many payments the block has:

| Field | Bytes | Meaning |
| Version | 4 | Which rules the block follows |
| Previous hash | 32 | The link |
| Merkle root | 32 | All payments in one hash |
| Time | 4 | Seconds since 1970 |
| Bits | 4 | The target, in short form |
| Nonce | 4 | The number that miners change |

## The puzzle is an inequality

Read the 256-bit hash as a number. The block is valid if the number is not above a target $T$:

$$ H(H(\text{header})) \le T $$

"Starts with many zeros" is only another way of saying that the number is small. The target is stored in the 4 bytes called bits, as a coefficient $c$ (3 bytes) and an exponent $e$ (1 byte):

$$ T = c \cdot 256^{\,e-3} $$

The first block had the bits 1d00ffff, so $c$ is 00ffff, or 65,535, and $e$ is 1d, or 29.

## How many tries?

Every hash behaves like a fair draw from $2^{256}$ numbers, of which $T + 1$ win:

$$ p = \frac{T+1}{2^{256}} $$

[proof The average number of tries is 1/p]
Let $E$ be the average. One try is always used. With probability $1 - p$ it fails, and you stand exactly where you began:

$$ E = 1 + (1-p)\,E \;\Rightarrow\; E = \frac1p $$

The chance to need exactly $k$ tries is $(1-p)^{k-1}p$, the geometric distribution.
[/]

[example The very first target]
With $T = 65535 \cdot 256^{26}$ the average is

$$ \frac{2^{256}}{T+1} \approx 4\,295\,032\,833 \approx 2^{32} $$

So one unit of **difficulty** is about $2^{32}$ hashes. Difficulty is defined as $D = T_{\max}/T$, and the work in a block is about $D \cdot 2^{32}$ hashes.
[/]

[logic Why trying longer does not bring you closer]
The formula for $E$ says "you stand exactly where you began". A miner who failed a million times is no nearer to success than one who has just started. This is called having **no memory**, and it is the reason why mining is fair: joining late costs you nothing.
[/]

[try In the demo above, you ask for 4 hexadecimal zeros. How many tries on average, and how often are more than 196,000 needed?]
$E = 16^4 = 65\,536$. The chance of failing $k$ times is $(1-p)^k \approx e^{-k/E}$. For $k = 3E \approx 196\,600$ it is $e^{-3} \approx 5\%$. One search in twenty takes more than three times the average.
[/]
`,

  chain: md`
## Equal ends mean equal pasts

[proof By induction, step by step back]
**Claim.** If two chains of the same length have the same last hash, then all their blocks are equal, unless someone has found a collision.

**Start.** Let $h_n = h'_n$, that is $H(B_n) = H(B'_n)$. Without a collision, $B_n = B'_n$.

**Step.** Equal blocks contain equal previous hashes, so $h_{n-1} = h'_{n-1}$. The same argument gives $B_{n-1} = B'_{n-1}$, and so on down to the first block.

One hash of 32 bytes therefore vouches for the whole history, which today is hundreds of gigabytes long.
[/]

## The price of an edit

If you change block $i$ in a chain of $n$ blocks, you must do again the work of blocks $i$ to $n$:

$$ W = \sum_{j=i}^{n} \frac{2^{256}}{T_j + 1} $$

And the honest network does not wait for you. Let the attacker have the share $q$ of all hash power and the honest miners $p = 1 - q$. In each interval of 10 minutes the gap changes on average by $p - q$ blocks:

- If $q < p$, the gap grows without end. The attacker needs luck, and lesson 12 computes how much.
- If $q > p$, a gap of $k$ blocks closes after about $k / (q - p)$ intervals.

[example With and without a majority]
**10% of the power, 100 blocks deep.** Making 100 blocks takes $100 / 0.1 = 1000$ intervals, about 7 days. In that time the honest miners add $1000 \times 0.9 = 900$ more. The attacker is now 900 behind.

**60% of the power, 100 blocks deep.** The gap closes after $100 / (0.6 - 0.4) = 500$ intervals, about 3.5 days. A majority does get there in the end.
[/]

[logic Longest or heaviest?]
Nodes do not count blocks, they add up the work $W$. Otherwise an attacker could lower the difficulty on a private branch and make many cheap blocks. The right rule is "the valid chain with the most work", although people often say "the longest chain".
[/]

[try An attacker has 55% of the power and starts 20 blocks behind. How long until the chains are level?]
$20 / (0.55 - 0.45) = 200$ intervals of 10 minutes, so about 33 hours on average.
[/]
`,

  "many-copies": md`
## Finding the first difference in 20 questions

Two nodes hold about 900,000 blocks each and their last hashes differ. Where did they part? The proof in lesson 6 tells us something useful: up to some block all hashes are equal, and after it all are different. So they can halve the search each time:

1. Compare the hash in the middle.
2. If it is equal, the difference is in the later half. If not, in the earlier half.
3. Repeat with that half.

$$ \lceil \log_2 900\,000 \rceil = 20 \text{ comparisons} $$

## What a light client saves

A Bitcoin header has 80 bytes, and about 52,560 blocks are made per year, because $6 \times 24 \times 365 = 52\,560$:

$$ 80 \times 52\,560 \approx 4.2 \text{ MB per year} $$

This fits on any phone. A full node stores up to several hundred gigabytes, but in return it does not need to believe anyone.

## Losing every copy

If each copy is lost with probability $p$ in a year, independently, the chance to lose all $n$ copies is

$$ P(\text{all lost}) = p^{\,n} $$

With $p = 0.1$ and only 5 copies this is $0.00001$. With thousands of copies it is no longer worth writing down. Again, the important word is **independently**.

[logic A majority of what?]
Counting computers would be useless, because one person can start a thousand of them. This is the **Sybil problem**. A blockchain must count something that cannot be copied. Proof of work counts energy and proof of stake counts locked coins.

[/]

[try Three nodes compare 1,000 blocks. At most how many hashes are compared to find where one of them went wrong?]
$\lceil \log_2 1000 \rceil = 10$ places. At each place three hashes are compared, so 30 hashes are read instead of 3,000.
[/]
`,

  coins: md`
## The rule that no coin appears from nowhere

For every normal transaction, what goes in must cover what goes out. The difference is the fee:

$$ \sum \text{inputs} = \sum \text{outputs} + \text{fee}, \quad \text{fee} \ge 0 $$

For the coinbase, the payment to the miner of block $h$:

$$ \text{coinbase}_h \le R(h) + \sum \text{fees in the block} $$

Add these up over all blocks. The fees cancel, since one side pays what the other receives. What is left is the total supply: **no more than the sum of the rewards**. Each node can check it alone.

## Why there will be 21 million

The reward $R$ halves every 210,000 blocks:

$$ R(h) = \frac{50}{2^{\lfloor h / 210000 \rfloor}} $$

[proof A geometric series]
All coins ever made:

$$ 210\,000 \times 50 \times \left(1 + \tfrac12 + \tfrac14 + \dots\right) $$

Call the sum in brackets $x$. Then $x = 1 + \tfrac{x}{2}$, so $x = 2$, and the total is $210\,000 \times 50 \times 2 = 21\,000\,000$.

The reward is counted in units of one hundred millionth of a coin and always rounded down, so the exact limit is a little lower: 20,999,999.9769 coins.
[/]

One halving takes $210\,000 \times 10$ minutes, which is 3.99 years. After the fourth halving in April 2024, $19\,687\,500$ coins existed, almost 94% of all.

[example The growth of the supply now]
At 3.125 coins per block, $3.125 \times 52\,560 = 164\,250$ new coins are made per year. With about 20 million already there, that is a growth of about 0.8% per year.
[/]

[logic What pays the miners later?]
The reward goes to zero, so one day the fees alone must pay for the safety of the chain. Whether they will be enough is an open research question, not a settled fact.
[/]

[try How many coins exist after the first two halvings, at block 420,000?]
$210\,000 \times 50 + 210\,000 \times 25 = 15\,750\,000$, exactly three quarters of 21 million.
[/]
`,

  transactions: md`
## Spending as an operation on sets

In the UTXO model the state $S$ is a set of unspent pieces. A transaction with the inputs $I$ and outputs $O$ is valid only if every input is in the set, every signature is right, and the sums fit. Then

$$ S' = (S \setminus I) \cup O $$

[proof Double spending is impossible inside one chain]
Suppose two transactions both spend the piece $u$, and the first is applied. Then $u \in I_1$, so $u \notin S'$. No later transaction can create $u$ again, because the name of a piece contains the hash of the transaction that made it. For the second transaction $I_2 \not\subseteq S'$, so it is refused.

What remains is the question of which of the two comes **first**. That is what consensus is for.
[/]

## The same with accounts

Ethereum keeps for each account a balance $b$ and a counter called nonce. A payment of $v$ with the fee $f$ is valid if the counter in the transaction is equal to the one in the state, and $b \ge v + f$. Then

$$ \begin{aligned} b_{\text{from}} &\leftarrow b_{\text{from}} - v - f \\ b_{\text{to}} &\leftarrow b_{\text{to}} + v \\ \text{nonce} &\leftarrow \text{nonce} + 1 \end{aligned} $$

Send the same signed payment twice and the second copy has an old counter. It is refused. Without the counter, a shop could replay your payment until your account was empty.

## What size costs

In Bitcoin you pay for space, not for value. For the common address type P2WPKH, the size in virtual bytes with $i$ inputs and $o$ outputs is about

$$ \text{size} \approx 10.5 + 68\,i + 31\,o $$

[example Two inputs, two outputs]
The size is $10.5 + 136 + 62 = 208.5$ virtual bytes. At 5 satoshi per virtual byte the fee is about 1,043 satoshi, no matter whether you send 10 or 10 million. Many small pieces in a wallet make every payment dearer.
[/]

## How a miner chooses

A miner wants the largest sum of fees that fits into the block. This is the knapsack problem, which is hard in general:

$$ \max \sum_{j \in B} f_j \quad \text{with} \quad \sum_{j \in B} w_j \le W_{\max} $$

Since each transaction is tiny compared to the block, a simple rule comes very close: sort by $f_j / w_j$, the fee per byte, and fill up from the top. So it is the fee **rate** that decides how long you wait.

[try Asha has pieces of 7, 4 and 2 coins and pays 8 with a fee of 0.5. Which pieces should she use?]
She needs 8.5. The pair 7 + 2 = 9 leaves a change of 0.5, and 7 + 4 = 11 leaves 2.5. Both use two inputs and cost the same fee. The first leaves a very small piece that may later cost more to spend than it is worth, so many wallets would prefer the second.
[/]
`,
};
