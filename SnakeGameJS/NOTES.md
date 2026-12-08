# Snake cheat sheet (1 page)

## The 3 things a game does
1. **State**: data about the game (`S`)
2. **Update**: change the data every tick (`step()`)
3. **Draw**: paint the data on the canvas (`render()`)

## Where to look (only 4 files matter at first)
| File | One-liner |
|---|---|
| `main.js` | the loop: `frame()` calls `step()` + `render()` |
| `game.js` | the rules: `step()` is the brain |
| `config.js` | numbers you can tweak (speeds, maps, skins) |
| `controls.js` | keys/swipes -> `turn("up")` |

Scripts load in order from the bottom of `index.html`. No imports. All files share one global scope.

## The loop
```
requestAnimationFrame(frame)   // ~60x per second
  -> enough time passed? (delay() ms)  -> step()   // logic ~13x/sec
  -> render()                                       // drawing every frame
```

## The snake
```js
body: [{x,y}, {x,y}, ...]   // body[0] = HEAD
dir:  {x:1, y:0}            // y goes DOWN on screen
```
**Move** = `body.unshift(newHead)` then `body.pop()`
**Grow** = `unshift` only (skip the pop)

## step() in 5 lines
1. take next turn from the queue
2. new head = head + dir
3. wall / rock / snake there? -> dead
4. ate food? -> grow, score, new food
5. check game over

## Input rules
- No 180° turns (would eat itself)
- Turns go in a queue (max 2) so fast key presses aren't lost

## Bot (`ai.js`)
Score each possible move: close to food = good, dead end (flood fill) = very bad, next to enemy head = bad. Pick lowest.

## Save
`localStorage` key `"snakeGameSave"`, stored as JSON. `persist()` saves.

## Online
Host runs the real game. Guests only send directions and draw what the host sends.

## Try it yourself (DevTools, F12 -> Console)
- type `S` -> see the live game
- type `S.snakes[0].body` -> see the snake cells
- edit a number in `config.js`, refresh, see what changes

## First tasks
- [ ] change `APPLES_PER_LEVEL`
- [ ] add 1 achievement in `ACHIEVEMENTS`
- [ ] make bombs more common in `spawnItem()`
- [ ] rebuild a mini snake (60 lines) from scratch
