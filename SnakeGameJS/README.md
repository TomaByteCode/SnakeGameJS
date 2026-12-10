# Snake Game

Open `index.html` in a browser. No server needed. Works on phones too.

## Features

- **Arena mode.** A big round open world with 18 bots. Steer toward the mouse or your finger, boost (costs length), eat glowing dots to grow, make others crash into your body. Live leaderboard and mini map. Can be played online (pick Arena in the Online tab, up to 8 players, drop-in, respawn).
- **2D and 3D views.** Switch any time with the 2D/3D button or the V key. In 3D you can tilt and spin the camera, or let it orbit.
- **Mobile.** D-pad, swipe, or tap left/right to turn. Vibration, fullscreen, auto-pause when you leave the app.
- **Customize tab.** Snake name, custom body and head colors, patterns, eyes (cute, angry, shades, sleepy), hats, trails, food type, floor style, board theme, accent color, d-pad size, effects on/off.
- **Multiplayer.** Pick Solo, 2P (two players on one device: WASD vs arrows, or two d-pads on a phone/tablet), Bots (1–3 AI snakes), or Online (create a room, share the code or invite link, up to 4 players). Crash into anyone and you're out, dead snakes turn into food, last snake alive wins +10 coins.
- **Leaderboard.** A Ranks tab with a top 10 per speed, map and mode, saved on this device, plus an optional global board (see below).
- **Gameplay.** 6 speeds, 6 maps, 4 modes (Normal, Zen, Chill, Banana), power-ups (⭐ 🐢 👻 ✂️ 💣), combos, levels.
- **Progress.** Coins, a shop with 9 skins and 7 board themes, 16 achievements, lifetime stats. Everything is saved in the browser.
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
- `src/ai.js` – the bot for the menu demo and Bots mode
- `src/arena.js` – Arena mode: open world, free movement, bots, drawing and controls
- `src/arena-net.js` – online Arena: host sends head positions and food changes ~20 times a second, guests rebuild and smooth the snakes
- `src/net.js` – online rooms
- `src/leaderboard.js` – local and global leaderboards
- `src/leaderboard-config.js` – where to paste your Supabase settings
- `src/render.js` – shared drawing: smooth movement, particles, food, eyes
- `src/render2d.js` – the 2D view
- `src/render3d.js` – the 3D view
- `src/ui.js` – score display, overlay, achievements
- `src/shop.js` – the shop
- `src/customize.js` – the Customize tab
- `src/controls.js` – keyboard, touch, buttons
- `src/main.js` – start-up and the frame loop

## Online play

Online rooms use [PeerJS](https://peerjs.com): the players' browsers connect directly to each other, and the free PeerJS server only helps them find each other. The host's browser runs the game. In the Online tab the host picks Classic (grid, 2–4 players) or Arena (open world, up to 8 players, friends can join mid-game and respawn). Online play needs an internet connection, and some school or work networks block it.

## Global leaderboard (optional)

The local top 10 works with no setup. For a shared board you need a free [Supabase](https://supabase.com) project:

1. Create a project, open **SQL Editor** and run:

```sql
create table scores (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 16),
  score int not null check (score between 1 and 5000),
  diff text not null check (diff in ('veryEasy','easy','normal','hard','veryHard','insane')),
  map text not null check (map in ('classic','compact','pillars','portal','maze','chaos')),
  mode text not null check (mode in ('normal','zen','chill','banana')),
  created_at timestamptz not null default now()
);
create index on scores (diff, map, mode, score desc);
alter table scores enable row level security;
create policy "anyone can read" on scores for select using (true);
create policy "anyone can add" on scores for insert with check (true);
```

2. In **Project Settings → API**, copy the **Project URL** and the **anon public** key into `src/leaderboard-config.js`.

The anon key is meant to be public; the rules above only let people read scores and add new ones (no editing or deleting). The game runs in the browser, so a determined cheater can still post fake scores. Players choose whether to post their scores (a checkbox in the Ranks tab, off by default), and only their snake name and score are sent.
