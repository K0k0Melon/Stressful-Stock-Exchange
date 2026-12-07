# Stressful Stock Exchange — Game Spec

> A 10-day fruit-market strategy game. Work out the hidden rules, read the other traders, and finish with the most Seeds.

**Stack:** React · TypeScript · Vite · Tailwind CSS · Vitest (engine tests) · Playwright (smoke test)

---

## 1. Overview

- The player starts with **100 Seeds** and trades shares of **5 fruit stocks** over **10 days**.
- **4–5 NPC traders** play in the same market. Each NPC starts with 100 Seeds and follows a strict, deterministic buying rule.
- Prices move with **total demand** (player + NPCs). On top of that, **2–3 secret Hidden Rules** are drawn at random at the start of each game.
- After Day 10, every share is sold back into Seeds. **Most Seeds wins.**
- The skill being tested: work out from the price charts and the NPC trade log *why* prices move, then trade ahead of it.

## 2. Glossary

| Term | Meaning |
|---|---|
| **Seeds** | The currency. Always a whole number. |
| **Fruit slot** | One of the 5 tradable stocks (index 0–4). Rules and NPCs refer to slots, not to what a fruit is. |
| **Day `d`** | A trading round, `d = 1..10`. |
| **Price `P[x][d]`** | Fruit `x`'s price during day `d`. All trades on day `d` happen at this price. `P[x][1]` is the starting price. |
| **Closing price** | `P[x][11]`, the price produced after Day 10 resolves. Used for liquidation. |
| **Change `C[x][d]`** | `P[x][d] / P[x][d-1] − 1`, defined for `d ≥ 2`. The move *into* day `d`. |
| **Net demand** | Shares bought minus shares sold of a fruit on one day, across all traders. |
| **Wallet** | A trader's Seeds plus holdings (shares per fruit, with average cost). |
| **Hidden Rule** | A secret price modifier active for the whole game. |
| **NPC strategy** | The secret, deterministic rule an NPC trades by. |
| **NPC character** | The name and portrait an NPC shows. It is paired with a strategy at random. |

## 3. Game Setup

All setup randomness comes from one injected `Rng` (see §10).

1. **Fruits:** draw **5** distinct fruits at random from the fruit pool (currently 9: Banana, Coconut, Cranberry, Lemon, Mango, Orange, Pear, Pineapple, Strawberry; see `src/engine/fruits.ts`). They fill slots 0–4. Each starting price is a random whole number from **5 to 20**.
2. **Hidden Rules:** draw **2–3** distinct rules from the rule pool. Each rule's `setup` binds its parameters at random (which fruit slots, and so on).
3. **NPCs:** draw **4–5** distinct strategies from the NPC pool. Pair each with a randomly chosen, distinct character (name + portrait). Each strategy's `setup` binds its parameters at random (e.g. Loyalist's favourite fruit).
4. **Wallets:** the player and every NPC start with 100 Seeds and no shares.

**Randomness policy**

- **Development and tests:** use fixed rule and NPC sets with a fixed RNG seed, so results are reproducible.
- **Shipped game:** the pools grow to about 20 author-written Hidden Rules and about 20 NPC strategies. Combined with random slot binding, games are very unlikely to repeat.
- The seed comes from crypto or time and is **never shown**. There are no replay codes.

## 4. Daily Loop (Day 1 → Day 10)

Trading is **simultaneous**. Neither the player nor the NPCs see each other's trades for today until the day ends.

1. **Show** today's prices, price history, the per-NPC trade log for every earlier day, and the player's wallet.
2. **Player queues orders** (buy or sell, fruit, whole-share quantity). Each order is checked against what the player will have once their earlier orders today have run:
   - Buys need enough Seeds.
   - Sells need enough shares. There is no shorting.
   - Queued orders can be removed before ending the day.
3. **End Day** (player clicks it):
   1. Each NPC calls `decide()` with what was known at the **start** of day `d`: prices up to `P[·][d]` and trade logs up to day `d−1`. NPCs do not see the player's orders for today.
   2. NPC orders are trimmed to fit that NPC's own Seeds and holdings.
   3. **All orders run at `P[·][d]`.** Supply is unlimited, so the order they run in doesn't matter.
   4. **Price resolution** produces `P[·][d+1]` (see §5).
   5. Today's trades are added to the trade log and today's prices to the price history. The day advances.
4. After Day 10 resolves → **End of Game** (see §8).

## 5. Price Math

`nextPrice()` is a pure function. For each fruit `x` on day `d`:

```
net      = sharesBought[x] − sharesSold[x]              // all traders, today
demand   = k · net
rules    = Σ ruleDelta[x]                               // from every active Hidden Rule
noise    = rng.uniform(−noisePct, +noisePct)
pct      = clamp(demand + rules + noise, −clampPct, +clampPct)
P[x][d+1] = max(1, round(P[x][d] · (1 + pct)))
```

**The steps always run in this order:** demand → rules → noise → clamp → round → floor.

### Tunable config (`src/engine/config.ts`)

| Constant | Default | Notes |
|---|---|---|
| `days` | 10 | |
| `startingSeeds` | 100 | Player and every NPC |
| `startPriceMin` / `startPriceMax` | 5 / 20 | |
| `k` | 0.02 | +2% per net share |
| `clampPct` | 0.40 | Max ±40% per day |
| `noisePct` | 0.02 | ±2% |
| `minPrice` | 1 | Price floor |
| `npcSpendFraction` | 0.30 | NPC buy sizing |
| `hiddenRuleCount` | 2–3 | |
| `npcCount` | 4–5 | |

## 6. Hidden Rules

### Interface

```ts
interface HiddenRule<P> {
  id: string;
  name: string;           // shown on the reveal screen
  description: string;    // plain-language explanation for the reveal
  setup(rng: Rng, fruitSlots: number[]): P;              // bind random params once per game
  apply(ctx: RuleContext, params: P): number[];          // per-fruit pct delta, length 5
}
// RuleContext: read-only price history P[·][1..d] and today's net demand.
```

- Rules are **pure**. They read history and never change state.
- They cannot use the RNG inside `apply`. All randomness happens in `setup`.
- Several rules can affect the same fruit. Their effects add up before the clamp.

### Starter pool (Milestone 5)

| Rule | Params | Effect when computing `P[·][d+1]` |
|---|---|---|
| **Inverse Pair** | Two distinct fruits A, B | B gets `−0.5 × C[A][d]`. When A rises, B falls the next day. |
| **Delayed Echo** | Fruit X | X gets `+0.5 × C[X][d−1]`. Half of X's move from two days ago repeats. |
| **Bubble Crash** | Fruit X | If `C[X][d]`, `C[X][d−1]` and `C[X][d−2]` are all > 0, X gets `−0.30`. |
| **Bargain Bounce** | Fruit X | If `d ≥ 2` and `P[X][d]` is strictly X's lowest price so far, X gets `+0.15`. |

A rule whose required history doesn't exist yet (e.g. `C[·][d−2]` on Day 2) contributes `0`.

### Guidelines for writing new rules (goal: about 20)

- It must be **deducible** from the price charts and trade log within a few days.
- Its effect should be well below `clampPct`, so demand still matters.
- It refers to **fruit slots** passed in through `setup`, never to a specific fruit by name.
- It must be deterministic given its params and the history.

## 7. NPC Strategies

### Interface

```ts
interface NpcStrategy<P> {
  id: string;
  name: string;           // e.g. "Chaser", shown on the reveal screen
  description: string;
  setup(rng: Rng, fruitSlots: number[]): P;
  decide(view: MarketView, wallet: Wallet, params: P): Order[];
}
// MarketView: prices up to P[·][d], trade log up to day d−1 (including the player's trades).
```

- `decide` is **strict and deterministic**: no RNG, and the same inputs always give the same orders.
- **Ties** (e.g. two fruits with the same top gain) go to the lowest fruit slot index.
- **Buy sizing:** spend `npcSpendFraction` of current Seeds, rounded down to whole shares. If that comes to 0 shares but at least 1 share is affordable, buy 1 share.
- If a strategy needs history that doesn't exist yet (e.g. "yesterday's change" on Day 1), it places no order that day.

### Starter pool (Milestone 4)

| Strategy | Params | Rule |
|---|---|---|
| **Chaser** | — | Buys the fruit with the highest `C[·][d]`. Sits out if no fruit rose. |
| **Bargain Hunter** | — | Buys the fruit with the lowest `C[·][d]`. Sits out if no fruit fell. |
| **Loyalist** | Fruit X | Buys X every day. Never sells. |
| **Copycat** | — | Repeats the player's orders from day `d−1`, trimmed to fit its own Seeds and holdings. |
| **Profit Taker** | — | Sells all of any holding priced at ≥ 120% of its average cost. If it then holds nothing, buys the cheapest fruit. |

NPCs never sell except where their rule says so. Liquidation at game end covers everything else.

### Guidelines for writing new strategies (goal: about 20)

- It must be identifiable from the trade log within 3–5 days.
- It uses only `MarketView`, its own wallet and its params.
- Behaviour should differ clearly from the existing strategies, so two NPCs in one game can be told apart.

## 8. End of Game

1. After Day 10 resolves, every holding of every trader is sold at the **closing price** `P[·][11]`.
   - Day 10 demand therefore affects the payout. This is a deliberate choice and can be changed later (alternative: liquidate at `P[·][10]`).
2. The **leaderboard** ranks the player and all NPCs by final Seeds. Equal Seeds share a rank.
3. The **player wins** if they hold rank 1, shared or not.
4. The **reveal screen** shows:
   - Each active Hidden Rule, with its name, description and bound fruits.
   - Each NPC character with its strategy name and description.
   - Final Seeds and the full price chart.
5. Play again → a new game (new random setup).

## 9. UI

**Theme:** a farm market. Panels are chalkboards in bevelled wooden frames, the main buttons are harvest yellow, and the secondary buttons are wooden planks. Headings and numbers use the Jersey 10 pixel font, which has clear, unambiguous digits, and body text uses the system font. Panels are kept few and compact so the farm background stays visible.

- **Start screen:** title sign, short rules, the fruit pool, and an "Open the market" button.
- **Market screen:**
  - **Top bar:** title, page tabs (Market · Charts · Barn), *Day d/10*, and a **seed counter (top right)** showing the Seeds in hand. The background pause button is also here.
  - **Rivals page:** one card per NPC (portrait + name) listing what it bought and sold each day, newest first. Their rules and Seeds stay hidden until the end.
  - **Market page:** five fruit stalls (art, price, change, shares owned). Clicking a stall picks it for trading. Below the stalls is a compact order panel (buy/sell, shares, Max) with today's queued orders.
  - **Charts page:** price history drawn as **fruit vines**:
    - Each vine is in its fruit's own colour (`FRUIT_COLORS` in `src/ui/format.ts`), with leaves between days and the fruit's icon at its tip, so colour is never the only cue.
    - The curves pass exactly through each price and never bulge past it.
    - The y-axis zooms to the prices seen, with a minimum span of 8 Seeds.
    - Selecting a fruit in the legend highlights its vine.
    - Hover, or focus + arrow keys, reads every price for a day. A table view gives the same numbers.
  - **Barn page:** Seeds in hand, fruit value, total worth, the fruit you own (shares, average price paid, value, gain), and the trade log.
  - **End Day bar:** fixed at the bottom of every page. Shows how many orders are queued, the Seeds left after they run, and the End Day button.
- **End screen:** final Seeds, gain, leaderboard, an optional market chart, and Play again.
- **Accessibility:**
  - All text clears 6:1 contrast on the chalkboard.
  - Price moves always carry ▲/▼ and a sign as well as colour.
  - Everything is reachable by keyboard.
  - A new day is announced to screen readers.
  - Reduced-motion players get a still background.

## 10. Art Assets

**All art is made by the project owner.** Claude creates no art. Missing art falls back to a **coloured box with a text label**.

| Asset | Path | Format |
|---|---|---|
| Fruit stocks (pool of 9) | `src/assets/fruits/<Name>Stock.png` | 32×32 pixel art, transparent. Drawn at whole multiples (32, 64) so pixels stay crisp |
| NPC characters (11) | `src/assets/npcs/npcs.piskel` | Piskel project, one 41×50 frame per character, transparent. Read directly at build time, so edits in Piskel show up as-is. Names live in `src/engine/npcs/characters.ts` |
| Background | `src/assets/background/farm-loop.mp4` | 1548×878 H.264 loop, ~3.6 s, audio removed |
| Background still | `src/assets/background/farm-still.jpg` | First frame of the loop |

- `src/ui/assets.ts` is the single manifest. Any `<Name>Stock.png` in the fruits folder is picked up automatically as fruit id `<name>`. Adding a new fruit takes two steps: drop in its PNG, then add one line to `src/engine/fruits.ts`.
- The background loops behind the dashboard as a muted, decorative video, dimmed so the panels in front stay readable. Panels are near-opaque.
- **Motion:** the background starts paused for players whose system asks for reduced motion. A Pause/Play background button is always available, and the choice is remembered.
- NPC art belongs to the **character**, never the strategy. Characters are paired with strategies at random, so a portrait never gives away an NPC's rule.

## 11. Architecture

```
src/
  engine/              // pure TypeScript, no React
    config.ts          // tunable constants
    types.ts           // Fruit, Wallet, Order, GameState, ...
    rng.ts             // seeded RNG (injectable)
    market.ts          // nextPrice()
    trading.ts         // order validation and execution
    game.ts            // newGame(), resolveDay(), liquidate(), leaderboard()
    rules/             // HiddenRule interface, registry, one file per rule
    npcs/              // NpcStrategy interface, registry, one file per strategy
  ui/                  // React components, assets.ts manifest
    useGame.ts         // useReducer wrapping engine functions
  assets/              // user-provided art
tests/ (or *.test.ts next to source)
```

- Game state is plain serializable data. Engine functions are `(state, input) → newState`.
- No backend and no persistence in v1.

## 12. Milestones

Each milestone ends with **green tests** and something usable.

### M1 — Scaffold + Market Math
- Vite + React + TS + Tailwind + Vitest project.
- `types.ts`, `config.ts`, seeded `rng.ts`, `nextPrice()`.
- **Tests:**
  - Positive net demand raises the price and negative lowers it.
  - The clamp holds at ±40%.
  - The floor holds at 1.
  - Noise stays within ±2%.
  - The same seed gives the same output.

### M2 — Headless Game Loop
- Wallets, order validation (cash, holdings, whole shares), `newGame()`, `resolveDay()`, 10-day progression, liquidation, leaderboard with shared ranks. No NPCs or rules yet.
- **Tests:**
  - A scripted 10-day game with a fixed seed reaches an exact expected final Seed count.
  - Invalid orders (overspend, short, fractional) are rejected.

### M3 — Playable Solo UI
- Start screen, market screen (price board, history chart, trade panel, wallet, End Day), end screen.
- Asset manifest with placeholders for fruits and background.
- **Tests:**
  - Manual: `npm run dev` lets you play all 10 days.
  - Playwright smoke test: start → trade → End Day ×10 → end screen shows final Seeds.

### M4 — NPC Traders
- `NpcStrategy` interface and registry, the 5 starter strategies, character pool with portrait slots, random roster draw and pairing, trimming to each NPC's Seeds and holdings, per-NPC trade log in the UI. NPCs on the leaderboard.
- **Tests:**
  - One unit test per strategy against hand-built histories.
  - A property test that NPCs never overspend or short over a full simulated game.

### M5 — Hidden Rules + Reveal
- `HiddenRule` interface and registry, the 4 starter rules, random draw of 2–3 with random slot binding, rule effects added to `nextPrice()` in the order demand → rules → noise → clamp → floor, end-game reveal screen.
- Add a "How to add a Hidden Rule / NPC strategy" section to this spec.
- **Tests:**
  - One unit test per rule.
  - A game with a fixed rule set and fixed seed produces an exact expected price path.

## 13. Out of Scope (v1)

Hints during play, save/load, sound, difficulty levels, multiplayer, transaction fees, short selling.
