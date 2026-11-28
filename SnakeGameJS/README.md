# Snake Game

A small canvas-based Snake game. Use the arrow keys or W, A, S and D to move, eat food to grow, and avoid the walls and your tail. Click Reset to start again.

Click Start on the opening screen to begin. Your high score is saved in this browser using localStorage, when browser storage is available.

## Run locally

Serve this folder with a local web server, for example:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 in your browser. A server is needed because the game uses JavaScript modules.

## Project structure

- `index.html` sets up the canvas, score and reset button.
- `assets/styles/main.css` contains the existing styling.
- `src/main.js` connects the page to the game.
- `src/core/config.js` holds shared colors and the grid size; `src/core/game.js` coordinates the game loop and state.
- `src/entities/` creates and moves the snake and creates food.
- `src/systems/` contains controls, collision checks, canvas rendering and score display.

The modules keep each responsibility separate while the game loop controls their order. Reset also clears the pending timer so repeated resets do not start multiple loops.
