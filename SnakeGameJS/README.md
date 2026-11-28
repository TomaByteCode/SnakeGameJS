# Snake Game

A small canvas Snake game. Use the arrow keys or W, A, S and D to move. Eat apples to grow and avoid the walls, your tail, and obstacles.

Choose one of five speeds and one of three maps before you start. Every five apples advances a level and makes the snake faster. Your high score is saved in this browser.

## Run locally

Serve this folder with a local web server, for example:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 in your browser. A server is needed because the game uses JavaScript modules.

## Project structure

- `index.html` sets up the canvas, score and reset button.
- `assets/styles/main.css` contains the game styles.
- `src/main.js` connects the page to the game.
- `src/core/` contains configuration and the game loop.
- `src/entities/` contains the snake and food.
- `src/systems/` contains controls, collisions, rendering and scoring.

The shop, coins, and unlockable skins are planned for later.
