# SnakeGameJS

A Snake game built with plain JavaScript, HTML and CSS, with 2D and 3D views, multiplayer, a shop and a leaderboard. No build step and no dependencies.

**[Play SnakeGameJS on GitHub Pages](https://tomabytecode.github.io/SnakeGameJS/)**

![SnakeGameJS in 2D view, with the menu and a demo snake](screenshots/game-2d.png)

![SnakeGameJS in 3D view](screenshots/game-3d.png)

![SnakeGameJS Arena mode, a big open world with bots](screenshots/arena.png)

## Features

- **Arena mode.** A huge round open world with 18 bots. Your snake moves freely toward your mouse or finger, boosting makes it fast but costs length, and glowing dots make it grow. Snakes that crash into another snake's body turn into food. It has a live leaderboard and a mini map, and you can play it online with up to 7 friends.
- **2D and 3D views.** Switch with the 2D/3D button or the V key. In 3D you can tilt and spin the camera, or let it orbit.
- **Gameplay.** 6 speeds, 6 maps (Classic, Compact, Pillars, Portal, Maze, Chaos), 4 modes (Normal, Zen, Chill, Banana), power-ups (⭐ 🐢 👻 ✂️ 💣), combos up to x10, and a new level every 5 bites.
- **Multiplayer.** Solo, 2P on one device, 1–3 bots, online rooms for up to 4 players, or the Arena. The last snake alive wins +10 coins.
- **Customization.** Snake name, colors, patterns, eyes, hats, trails, food, floor, board theme, accent color, d-pad size and effects.
- **Progress.** Coins, a shop with 9 skins and 7 board themes, 16 achievements and lifetime stats, all saved in the browser.
- **Leaderboard.** A local top 10 for each speed, map and mode, plus an optional global board.
- **Mobile.** D-pad, swipe or tap to turn, vibration, fullscreen, and auto-pause when you leave the app.
- **Demo snake.** In the menu, a bot plays with your current look so you can see your changes live.

## Controls

| Action | Keys |
|---|---|
| Move | Arrow keys or WASD |
| Pause | Space or P |
| Restart | R |
| Switch 2D / 3D | V |
| Menu | Esc |

In the Arena, steer with the mouse (or the arrow keys or A/D), and hold the mouse button, Space or the up arrow to boost. On phones, drag to steer, and hold ⚡ or use a second finger to boost.

In 2P mode, player 1 uses WASD and player 2 uses the arrow keys. On phones, swipe, use the d-pad or tap the left or right half of the board.

## Run locally

Open `SnakeGameJS/index.html` in a browser. You don't need a server. Online rooms need an internet connection.

## Project structure

The game is in the `SnakeGameJS/` folder. The scripts are loaded in order at the bottom of `index.html` and share one global scope (no imports).

- `index.html`: page layout
- `assets/styles/main.css`: styles
- `src/config.js`: speeds, maps, modes, skins, themes, customization options, achievements
- `src/storage.js`: saving and loading progress
- `src/colors.js`: color helpers and snake colors
- `src/dom.js`: page helpers, pop-up messages, vibration
- `src/sound.js`: sound effects
- `src/game.js`: game rules (movement, food, power-ups, game over)
- `src/ai.js`: the bot for the menu demo and Bots mode
- `src/arena.js`: Arena mode (open world, free movement, bots, its own drawing and controls)
- `src/arena-net.js`: online Arena (what the host sends and how guests show it)
- `src/net.js`: online rooms (PeerJS)
- `src/leaderboard.js` and `src/leaderboard-config.js`: local and global leaderboards
- `src/render.js`, `src/render2d.js`, `src/render3d.js`: drawing (shared code, 2D view, 3D view)
- `src/ui.js`: score display, overlay, achievements
- `src/shop.js`: the shop
- `src/customize.js`: the Customize tab
- `src/controls.js`: keyboard, touch and buttons
- `src/main.js`: start-up and the frame loop

New to the code? Start with [`SnakeGameJS/NOTES.md`](SnakeGameJS/NOTES.md), a one-page cheat sheet that explains how the game works.

## Online play

Online rooms use [PeerJS](https://peerjs.com). Players' browsers connect directly to each other, and the free PeerJS server only helps them find each other. The host's browser runs the game. Some school or work networks block this.

In the Online tab the host picks the game:

- **Classic:** the grid game for 2–4 players. The last snake alive wins.
- **Arena:** the open world for up to 8 players, plus bots. Friends can join while the game is running, and when you die you press Respawn while the game keeps going for everyone else. The host can even start alone and let friends drop in later.

The game runs in the host's browser, so if the host closes the tab or goes back to the menu, the game ends for everyone.

## Global leaderboard (optional)

The local leaderboard works without any setup. A shared global board needs a free [Supabase](https://supabase.com) project. The SQL and steps are in [`SnakeGameJS/README.md`](SnakeGameJS/README.md#global-leaderboard-optional). Then paste your project URL and anon key into `src/leaderboard-config.js`.

## Deployment

Every push to `main` deploys the `SnakeGameJS/` folder to GitHub Pages through `.github/workflows/pages.yml`.
