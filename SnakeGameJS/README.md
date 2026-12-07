# Snake Game

Open `index.html` in a browser, no server needed.

## Files

- `index.html` – page layout
- `assets/styles/main.css` – styles
- `src/config.js` – speeds, maps, skins, themes, achievements
- `src/storage.js` – saving coins, high scores, unlocks
- `src/dom.js` – page elements and toasts
- `src/sound.js` – sound effects
- `src/game.js` – game loop, movement, power-ups
- `src/ui.js` – score panel and achievements
- `src/rendering.js` – drawing the board, snake and items
- `src/shop.js` – the shop
- `src/controls.js` – keyboard, swipe, buttons, menu

## Features

- 6 speeds (incl. INSANE), 6 maps (Classic, Compact, Pillars, Portal with wrap-around walls, Maze, Chaos with random rocks)
- 4 modes: Normal, Zen (no death), Chill (no speed-up), Banana (controls flipped)
- Power-ups: ⭐ golden apple, 🐢 slow-mo, 👻 ghost, ✂️ scissors, 💣 bomb
- Combo multiplier, levels every 5 apples, high score per speed/map/mode
- Coins and a shop with 6 snake skins and 5 board themes
- 10 achievements, particles, screen shake, sounds with a mute button
- Keyboard (arrows/WASD, Space/P pause, R restart, Esc menu), swipe and on-screen arrows on phones
- Auto-pause when you switch tabs; progress saved in the browser
