import { unitSize } from "../core/config.js";

export function changeDirection(event, velocity) {
  const key = event.keyCode;
  const goingUp = velocity.y === -unitSize;
  const goingDown = velocity.y === unitSize;
  const goingRight = velocity.x === unitSize;
  const goingLeft = velocity.x === -unitSize;

  if ((key === 65 || key === 37) && !goingRight) {
    return { x: -unitSize, y: 0 };
  }
  if ((key === 87 || key === 38) && !goingDown) {
    return { x: 0, y: -unitSize };
  }
  if ((key === 68 || key === 39) && !goingLeft) {
    return { x: unitSize, y: 0 };
  }
  if ((key === 83 || key === 40) && !goingUp) {
    return { x: 0, y: unitSize };
  }
  return velocity;
}
