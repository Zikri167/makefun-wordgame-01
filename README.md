# makefun-wordgame-01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zikri167/makefun-wordgame-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zikri167/makefun-wordgame-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Echo Chain is a last-letter word game with a rotating rule card. A prompt word appears in large type with its final letter highlighted and glowing; your next word must start with that letter, come from the built-in dictionary of 7,131 common English words (plurals and verb forms included, so "dogs", "went" and "running" all count), obey the rule card on the table (for example a double letter, exactly six letters, no letter E, or a vowel ending), and not repeat a word already in the chain. New players get a gentle warm-up: the first two words carry no timer and no rule card, so the chain itself is learned before the pressure arrives. Rule cards are only dealt when at least three dictionary words can satisfy them for the current starting letter, so the chain never asks for the impossible, and the card shows how many words fit plus the masked shape of one real answer. A live checklist ticks each condition as you type, so you can fix a word before submitting it, and a near-miss spelling earns a friendly "Did you mean…?" suggestion. Every three correct words the rule card changes. Every eight correct words you level up — confetti falls, the per-word timer shrinks, harder rule cards join the deck, and you regain a heart. Streaks build a combo multiplier (x2, x3, then x4) on every word, a flame marks a streak of five or more, and each correct answer climbs a pentatonic ladder so a long chain literally sounds better and better. Wrong submissions shake and explain which condition failed, without costing a heart; running out of time or skipping costs one of your three hearts and shows a word that would have worked. Hints come in two stages: the first letters of a valid word for 15 points, then the full word for 40. Scoring rewards word length, rule obedience, leftover time, and combos, and the game-over screen shows your final score, level reached, longest word, best streak, full chain, progress toward your next title (from First Echo up to Living Dictionary), and the word that would have saved your last heart. A Daily Challenge mode deals everyone the same date-seeded chain each day, and the end screen offers a one-tap copyable result line for comparing scores with friends. Best score and longest chain persist between visits.

Controls: type anywhere to focus the word box, press Enter or Submit to play a word, press Esc to clear it, and use the Hint, Skip, and sound buttons with the mouse or touch. The layout is responsive and plays comfortably on a phone.

## Run it

```sh
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000 in a browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=63s6rw9w&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
