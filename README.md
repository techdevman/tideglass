# tideglass

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/techdevman/tideglass/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/techdevman/tideglass/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Tideglass** is an original two-player trick-taking card game for the browser. You duel Vesper, an opponent who reads your card backs as you read hers: every face-down card shows the colour and shape of its suit, she lifts the card she means to play before she plays it, and every lead and answer comes with a tell in words.

Thirty-six cards in four suits, each told apart by colour **and** shape, values 1 to 9:

| Suit | Shape | Rule |
|---|---|---|
| Tide | blue drop | **Mend**: when Tide wins a trick, its player heals 2 |
| Ember | orange flame | **Scorch**: when Ember wins, it deals +2 damage |
| Root | green stone | **Thorns**: when Root loses, the winner takes 2 |
| Gale | violet star | **Every suit**: always counts as in kind |

Each trick, the leader plays a card and the other answers. Answering in the led suit is *in kind* and adds +2 power. Higher power takes the trick and the loser takes the difference in life; the leader wins ties. Twenty life each, five cards in hand, draw after every trick: take hers to nothing before she takes yours. Every hand is a decision: lead a suit she cannot answer in kind, bait a cheap Root to sting her, or hold your Gale for the answer that is always in kind.

Vesper plays what she can read: the suits on your card backs are open to her, as hers are to you, and she lifts the card she means to play before she plays it. The title screen sets how hard she plays: **Calm** (she lets tricks go), **Keen** (her best play) or **Ruthless** (her best, and you start wounded on 14 life). While you answer, every card in hand that would be in kind wears a gold +2 seal.

Title, table, win and loss screens; cards slide, flip and snap; damage and healing float off the life panels; a win lands in confetti. All art and sound are drawn in code: no assets, no libraries, no network.

Controls: click a card or press 1–9 to play it; Enter or click to deal and to play again; 1–3 on the title pick Vesper's setting; H shows the rules; M mutes; R restarts.

## Run it

```sh
node serve.ts            # then open http://localhost:8080 in a desktop browser
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts    # the hand-in: out/game, out/screenshots, out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=29waznmd&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
