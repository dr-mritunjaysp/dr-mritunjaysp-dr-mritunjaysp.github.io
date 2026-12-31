/** Maths text for lessons 1 to 4. The small markup is explained in ../maths.tsx; run scripts/blockchain-formulas.mjs after changing a formula. */
const md = String.raw;

export const foundations: Record<string, string> = {
  "what-is-blockchain": md`
Every blockchain, from Bitcoin to Cosmos, can be written in three short lines of mathematics. The rest of the course fills them in.

## 1. A ledger is a state machine

Call the state of the ledger $S$, for example the balance of every account. A transaction $T$ is a request to change it. A fixed function $\Upsilon$ says what the new state is, or that the request is not allowed.

$$ S_{t+1} = \Upsilon(S_t,\; T) $$

If all computers start from the same $S_0$ and apply the same transactions in the same order, they all end in the same state. So the whole problem shrinks to one question: **how do we agree on the order?**

## 2. The order is fixed by hashes

Each block $B_i$ contains the hash $h$ of the block before it, where $H$ is a hash function.

$$ h_i = H(B_i), \qquad h_{i-1} \in B_i $$

The last hash $h_n$ then depends on every block. Lesson 6 proves it.

## 3. The copies are kept honest by a majority

Suppose each of $n$ people keeps a copy, and each copy is right with probability $p$, independently of the others. The chance that the majority is right is

$$ P_{\text{maj}} = \sum_{k > n/2} \binom{n}{k}\, p^k (1-p)^{n-k} $$

| Copies n | One copy is right with p = 0.9 | The majority is right |
| 1 | 90% | 90% |
| 3 | 90% | 97.2% |
| 5 | 90% | 99.14% |
| 11 | 90% | 99.970% |
| 21 | 90% | 99.99986% |

[logic Where the argument can fail]
The formula needs two things: $p > \tfrac12$, and **independent** copies. If one company runs all 21 copies, they fail together and the sum means nothing. This is why people argue so much about how spread out a network really is.
[/]

[try Three friends keep the class notebook. Each makes a mistake with probability 0.2. How often is the majority right?]
Here $p = 0.8$. Two or three of them must be right:

$$ 3(0.8)^2(0.2) + (0.8)^3 = 0.384 + 0.512 = 0.896 $$

So 89.6%, better than any one of them alone.
[/]
`,

  hashing: md`
A hash function takes a text of any length and gives 256 bits:

$$ H : \{0,1\}^{*} \to \{0,1\}^{256} $$

## Collisions exist, but nobody can find one

There are more texts than hashes. Among $2^{256}+1$ different texts, two must share a hash, because there are only $2^{256}$ hashes to give out. This is the **pigeonhole principle**. Safety therefore does not mean that collisions do not exist. It means that finding one costs too much.

| Goal of the attacker | Expected tries | For 256 bits |
| Find a text for a given hash | $2^{n}$ | about $10^{77}$ |
| Find a second text with the same hash as this one | $2^{n}$ | about $10^{77}$ |
| Find any two texts with equal hashes | $2^{n/2}$ | about $10^{38}$ |

## Why collisions cost only the square root

Hash $q$ different texts into $N = 2^n$ possible values. The second must miss the first, the third must miss both, and so on. The chance that all are different is

$$ P_{\text{none}} = \prod_{i=1}^{q-1}\left(1 - \frac{i}{N}\right) \approx e^{-q(q-1)/2N} $$

The step uses $1 - x \approx e^{-x}$ for small $x$, and $1 + 2 + \dots + (q-1) = q(q-1)/2$. Set the result to one half and solve for $q$:

$$ q \approx \sqrt{2N \ln 2} \approx 1.18\,\sqrt{N} $$

[example The birthday puzzle]
With $N = 365$ days, $q \approx 1.18 \times 19.1 \approx 22.5$. In a class of only 23 students, two share a birthday with a chance of 50.7%. For SHA-256, $\sqrt{N} = 2^{128}$.
[/]

@birthday

## What happens inside SHA-256

SHA-256 cuts the message into blocks of 512 bits and stirs each block for 64 rounds. All numbers have 32 bits, and all sums are taken modulo $2^{32}$.

1. **Pad.** Add a 1 bit, then zeros, then the length of the message $\ell$ in 64 bits, so that the total is a multiple of 512. The number of zeros $k$ is the smallest that solves $\ell + 1 + k \equiv 448 \pmod{512}$.
2. **Stretch.** Cut the block into 16 words $W_0 \dots W_{15}$, and make 48 more from them.
3. **Stir.** Eight registers $a \dots h$ are mixed with one word $W_t$ and one constant $K_t$ in every round.
4. **Add.** The registers are added to the values they had before the block. The eight results, side by side, are the hash.

The stretching rule, for $t = 16 \dots 63$:

$$ W_t = \sigma_1(W_{t-2}) + W_{t-7} + \sigma_0(W_{t-15}) + W_{t-16} $$

One round of stirring:

$$ \begin{aligned} T_1 &= h + \Sigma_1(e) + \mathrm{Ch}(e,f,g) + K_t + W_t \\ T_2 &= \Sigma_0(a) + \mathrm{Maj}(a,b,c) \end{aligned} $$

Then every register moves down one place, with $e = d + T_1$ and $a = T_1 + T_2$. The helpers are simple bit operations, where $\ggg$ turns the bits around in a circle, $\gg$ shifts them out, and $\oplus$ is "one or the other, not both":

$$ \begin{aligned} \mathrm{Ch}(e,f,g) &= (e \land f) \oplus (\lnot e \land g) \\ \mathrm{Maj}(a,b,c) &= (a \land b) \oplus (a \land c) \oplus (b \land c) \\ \Sigma_0(a) &= (a \ggg 2) \oplus (a \ggg 13) \oplus (a \ggg 22) \\ \Sigma_1(e) &= (e \ggg 6) \oplus (e \ggg 11) \oplus (e \ggg 25) \\ \sigma_0(x) &= (x \ggg 7) \oplus (x \ggg 18) \oplus (x \gg 3) \\ \sigma_1(x) &= (x \ggg 17) \oplus (x \ggg 19) \oplus (x \gg 10) \end{aligned} $$

[logic Why each part is there]
**Ch** (choose) and **Maj** (majority) are not linear, so the function cannot be undone by solving equations. The **turns** carry a change to other bit places. The **sums** carry it upwards. The final addition is what makes a block hard to run backwards. The constants come from the square roots of the first 8 primes and the cube roots of the first 64, to show that nobody chose them with a hidden purpose. For example $\sqrt2 = 1.41421356\ldots$, and its fraction times $2^{32}$ is 6a09e667 in hexadecimal, the first starting value.
[/]

@sha

## How big is the avalanche?

If each of the 256 output bits flips with probability $\tfrac12$, the number of flipped bits has the mean and standard deviation

$$ \mu = \frac{256}{2} = 128, \qquad \sigma = \sqrt{256 \cdot \tfrac12 \cdot \tfrac12} = 8 $$

About 96% of the time the count lies between 112 and 144. Test this in the first demo of this lesson.

[try A system shortens its hashes to 64 bits to save space. How many files until a collision is likely?]
$1.18 \sqrt{2^{64}} = 1.18 \times 2^{32} \approx 5$ billion files. A single graphics card can hash that many in seconds, so 64 bits are not enough against an attacker.
[/]
`,

  "keys-and-signatures": md`
The public key is a point on a curve. The private key is the number of steps taken to reach it. Here is the whole path, from clock arithmetic to a forged signature.

## 1. Arithmetic on a clock

Work with the numbers $0 \dots p-1$, where $p$ is prime, and keep only the remainder after dividing by $p$. Adding and multiplying are easy. To divide by $a$, multiply by its inverse, the number with $a \cdot a^{-1} \equiv 1 \pmod p$. Fermat's little theorem gives it at once:

$$ a^{p-1} \equiv 1 \;\Rightarrow\; a^{-1} \equiv a^{p-2} \pmod p $$

For example $3^{-1} \equiv 5 \pmod 7$, since $3 \times 5 = 15 = 2 \times 7 + 1$.

## 2. Adding points on a curve

Bitcoin and Ethereum use the curve **secp256k1**:

$$ y^2 = x^3 + 7 \pmod p, \quad p = 2^{256} - 2^{32} - 977 $$

To add $P$ and $Q$, draw the line through them. It meets the curve once more. Mirror that point in the x axis and you have $P + Q$.

@curvefigure

[proof Where the formulas come from]
Write the line as $y = \lambda x + c$. Put it into the curve equation:

$$ x^3 - \lambda^2 x^2 - 2\lambda c\, x + (7 - c^2) = 0 $$

The three meeting points are the three roots, and the sum of the roots of such an equation is the coefficient of $x^2$ with the sign turned. So $x_1 + x_2 + x_3 = \lambda^2$. This gives $x_3$, the line gives the height, and the mirror turns its sign:

$$ \begin{aligned} x_3 &= \lambda^2 - x_1 - x_2 \\ y_3 &= \lambda (x_1 - x_3) - y_1 \end{aligned} $$

The slope is that of the chord, or of the tangent if both points are the same:

$$ \lambda = \frac{y_2 - y_1}{x_2 - x_1} \quad\text{or}\quad \lambda = \frac{3x_1^2}{2y_1} $$

Only $+$, $-$, $\times$ and $\div$ are used, so everything still works modulo $p$, where no curve can be seen any more.
[/]

@curve

## 3. The one-way street

Start at a fixed point $G$ and add it to itself $d$ times. The private key is $d$, the public key is $Q$.

$$ Q = d\,G = G + G + \dots + G \quad (d \text{ times}) $$

**Forward is fast.** Write $d$ in binary and double: $13G = 8G + 4G + G$ needs 3 doublings and 2 additions. A 256-bit key needs at most 255 of each.

**Backward is slow.** The best known general attack, Pollard's rho, looks for a collision between walks on the curve. By the birthday argument it needs about

$$ \sqrt{\pi n / 4} \approx 2^{128} \text{ steps} $$

## 4. Signing and checking (ECDSA)

Let $n$ be the number of points on the curve and $z$ the hash of the message. To **sign**, Asha picks a fresh random $k$ and computes

$$ \begin{aligned} R &= kG, \quad r = x_R \bmod n \\ s &= k^{-1}(z + r d) \bmod n \end{aligned} $$

The signature is $(r, s)$. To **check** it, Bala needs only $Q$:

$$ \begin{aligned} u_1 &= z s^{-1}, \quad u_2 = r s^{-1} \pmod n \\ R' &= u_1 G + u_2 Q, \quad \text{accept if } x_{R'} \bmod n = r \end{aligned} $$

[proof Why a true signature always passes]
Replace $Q$ by $dG$, then use the definition of $s$, which gives $s^{-1}(z + rd) = k$:

$$ \begin{aligned} R' &= u_1 G + u_2\, d\, G \\ &= s^{-1}(z + r d)\,G \\ &= k\,G = R \end{aligned} $$

Bala reaches the same point $R$ without ever seeing $d$ or $k$.
[/]

## 5. How one repeated number gives the key away

[proof Two signatures with the same k]
Two messages $z_1, z_2$ signed with the same $k$ have the same $r$, which anyone can see. Subtract the two equations:

$$ s_1 - s_2 = k^{-1}(z_1 - z_2) $$

So everybody can solve for $k$, and then for the private key:

$$ k = \frac{z_1 - z_2}{s_1 - s_2}, \qquad d = \frac{s_1 k - z_1}{r} \pmod n $$

This really happened: coins were stolen in 2013 from Android wallets whose random numbers repeated. Modern wallets work $k$ out from the key and the message by a fixed rule (RFC 6979), so it cannot repeat by accident.
[/]

@ecdsa

[try A seed phrase has 12 words from a list of 2,048. How many phrases are there, and how many are valid?]
Each word carries 11 bits, because $2^{11} = 2048$. Twelve words give $2^{132}$ phrases. Four of the bits are a checksum, so $2^{128}$ are valid. At a million million guesses per second, trying them all would take about $10^{19}$ years.
[/]
`,

  "merkle-trees": md`
## The tree as a formula

Let $H$ be the hash function and $\|$ mean "written one after the other". The leaves are the hashes of the payments. Each parent joins two children:

$$ h_{\text{parent}} = H(h_{\text{left}} \,\|\, h_{\text{right}}) $$

Every level halves the number of hashes, so for $n$ payments

$$ \text{levels} = \lceil \log_2 n \rceil, \quad \text{proof} = 32\,\lceil \log_2 n \rceil \text{ bytes} $$

Building the tree is cheap as well. When $n$ is a power of two, it takes $n + \tfrac n2 + \tfrac n4 + \dots + 1 = 2n - 1$ hashes.

[example One payment among 5,000]
$2^{12} = 4096$ is too few and $2^{13} = 8192$ is enough. The proof has 13 hashes, which is 416 bytes, instead of 5,000 payments of a few hundred bytes each.
[/]

## Why nobody can fake a proof

[proof A false proof would be a collision]
Suppose a cheat has a proof that the payment $x'$ is at a place where the tree really holds $x \neq x'$, and both proofs end in the same root.

Walk down both paths from the root. At the root the two hashes are equal. At the bottom the two inputs differ. So somewhere on the way there is a step where the **outputs are equal but the inputs differ**:

$$ H(u) = H(v), \qquad u \neq v $$

That is a collision of $H$. Finding one takes about $2^{128}$ tries, so faking a proof is at least as hard.
[/]

[logic Two details that real systems must get right]
**The odd leaf.** Bitcoin repeats the last hash when a level is odd. The lists $a, b, c$ and $a, b, c, c$ then have the same root. In 2012 this allowed a real attack that made nodes reject good blocks, and nodes now look for such repeats.

**Leaf or parent?** If a leaf may be 64 bytes long, it could pass for a pair of hashes. Newer designs put a different byte in front of leaves and parents, so that one can never stand for the other.
[/]

[try A supply chain writes 1,000,000 parcels into one tree each day. How much data proves one parcel?]
$\lceil \log_2 1\,000\,000 \rceil = 20$ hashes, so $20 \times 32 = 640$ bytes. For a thousand times more parcels only 10 more hashes are needed.
[/]
`,
};
