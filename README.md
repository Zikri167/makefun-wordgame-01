# makefun-wordgame-01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zikri167/makefun-wordgame-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zikri167/makefun-wordgame-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Spellchain turns the familiar last-letter chain into a game of aim. A spell word waits at the top of the page as a row of rune slots, the first already lit and the next one glowing. Every word you play must start with the last letter of the word before it, come from the built-in dictionary of 7,131 common English words (plurals and verb forms included, so "dogs", "went" and "running" all count), and be fresh — no repeats in a run. What makes it Spellchain is the landing: end your word on the glowing slot letter and the slot ignites gold, your combo multiplier climbs (x2, x3, x4), and steering points pour in. Land anywhere else and the chain still continues from that letter, but the slot stays dark, the points are small, and the combo resets. A live preview shows which letter your current word would land on, and a checklist confirms the chain start, dictionary membership, steering outcome, and freshness on every keystroke, with a friendly "Did you mean...?" for near-miss spellings.

Fill every slot to cast the spell; cast three spells to win. Each cast refills a heart, and the next spell is longer with a shorter per-word timer (45s, then 35s, then 28s). You have three hearts: running out of time or skipping costs one, while a wrong word costs none but the clock keeps running — and two failed tries on the same prompt earn a free nudge. Hints come in two stages, the opening letters of a steering word for 15 points, then the full word for 40, and the score line after every accepted word shows the arithmetic behind the points. The spell list is curated against a steering matrix computed from the dictionary, so every slot transition has at least four dictionary solutions; if drift plays ever leave no steering word, the glowing slot becomes a wild echo that any landing fills in silver, so the chain can never lock. The victory screen recaps the three spells, score, best combo, longest word, an earned title (from Novice Scribe to Grand Spellbinder), and the full chain, and best score and longest chain persist between visits. Small synthesized tones mark steering hits, drifts, and casts — no audio files, no network, fully offline.

Controls: type anywhere to focus the word box, press Enter or Play word to submit, press Esc to clear it, and use the Hint, Skip, and sound buttons with the mouse or touch. The layout is responsive and plays comfortably on a phone.

## Run it

```sh
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000 in a browser. The game is fully self-contained — system fonts only, synthesized sound, no network calls — so it also works offline from a plain file copy of the `game/` folder served by any static host.

---

<sub>Entered on [make.fun](https://make.fun/?ref=63s6rw9w&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
