# tidebreak-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/iAm-182/tidebreak-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/iAm-182/tidebreak-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Tidebreak Duels is an open-hand card duel against the Warden across three tide lanes. You see the Warden's hand and its committed intent every round, spend energy to build Twin, Flow and Resonance combos, counter its telegraphed suit with the counter wheel (Ember beats Grove beats Tide beats Ember, Gale wild), and win lane clashes to deal damage. Value-8 Wardens strike, mend, bloom or gust; once per round you may discard and redraw. Reduce the Warden from 30 life to 0 within 12 rounds. Playable with mouse (click card, click lane) and keyboard (1-5, Q/W/E, Enter, D, Esc, R), with synthesized sound and no network requests.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
