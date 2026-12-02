# makefun-wordgame-01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zikri167/makefun-wordgame-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zikri167/makefun-wordgame-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Echo Chain is a last-letter word game with a rotating rule card. A prompt word appears in large type with its final letter highlighted; your next word must start with that letter, come from the built-in dictionary of 2,246 common English words, obey the rule card on the table (for example a double letter, exactly six letters, no letter E, or a vowel ending), and not repeat a word already in the chain. Rule cards are only dealt when at least three dictionary words can satisfy them for the current starting letter, so the chain never asks for the impossible. A live checklist ticks each condition as you type, so you can fix a word before submitting it. Every three correct words the rule card changes, and the per-word timer shrinks as your chain grows. Wrong submissions shake and explain which condition failed, without costing a heart; running out of time or skipping costs one of your three hearts and shows a word that would have worked. Hints reveal the first two letters of a valid word for 15 points. Scoring rewards word length, rule obedience, leftover time, and streaks, and the game-over screen shows your final score, longest word, best streak, full chain, and an earned title from First Echo up to Grand Lexicon.

Controls: type anywhere to focus the word box, press Enter or Submit to play a word, press Esc to clear it, and use the Hint, Skip, and sound buttons with the mouse or touch.

## Run it

```sh
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000 in a browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=63s6rw9w&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
