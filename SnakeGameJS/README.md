# Snake Game

Open `index.html` in a browser. No server needed. Works on phones too.

## Features

- **2D and 3D views.** Switch any time with the 2D/3D button or the V key. In 3D you can tilt and spin the camera, or let it orbit.
- **Mobile.** D-pad, swipe, or tap left/right to turn. Vibration, fullscreen, auto-pause when you leave the app.
- **Customize tab.** Snake name, custom body and head colors, patterns, eyes (cute, angry, shades, sleepy), hats, trails, food type, floor style, board theme, accent color, d-pad size, effects on/off.
- **Gameplay.** 6 speeds, 6 maps, 4 modes (Normal, Zen, Chill, Banana), power-ups (⭐ 🐢 👻 ✂️ 💣), combos, levels.
- **Progress.** Coins, a shop with 9 skins and 7 board themes, 12 achievements, lifetime stats. Everything is saved in the browser.
- **Demo snake.** In the menu, a bot plays with your current look so you can see customization live.

## Files

- `index.html` – page layout
- `assets/styles/main.css` – styles
- `src/config.js` – speeds, maps, skins, themes, customization options, achievements
- `src/storage.js` – saving and loading progress
- `src/colors.js` – color helpers and snake colors
- `src/dom.js` – page helpers, pop-up messages, vibration
- `src/sound.js` – sound effects
- `src/game.js` – game rules: movement, food, power-ups, game over
- `src/ai.js` – the bot that plays the menu demo
- `src/render.js` – shared drawing: smooth movement, particles, food, eyes
- `src/render2d.js` – the 2D view
- `src/render3d.js` – the 3D view
- `src/ui.js` – score display, overlay, achievements
- `src/shop.js` – the shop
- `src/customize.js` – the Customize tab
- `src/controls.js` – keyboard, touch, buttons
- `src/main.js` – start-up and the frame loop
