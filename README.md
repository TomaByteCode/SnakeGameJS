# SnakeGameJS

A classic Snake game built with vanilla JavaScript modules, HTML, and CSS.

**[Play SnakeGameJS on GitHub Pages](https://tomabytecode.github.io/SnakeGameJS/)**

## Features

- Five speed settings
- Three maps, including a map with obstacles
- A new level every five apples, with the snake getting faster
- High score saved in your browser
- Retro glass-style interface
- Arrow key and WASD controls

## Play

Choose a difficulty and map, then select **Play**. Eat apples to grow and avoid the walls, your tail, and map obstacles. Use **Reset** to restart or **Back to menu** to change settings.

## Run locally

JavaScript modules need a local web server. From the `SnakeGameJS` folder, run:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Project structure

- `src/core/` contains game setup, configuration, and the game loop.
- `src/entities/` contains the snake and food.
- `src/systems/` contains controls, collisions, rendering, and scoring.
- `assets/styles/` contains the interface styles.

The shop, coins, and unlockable skins are planned for later.
