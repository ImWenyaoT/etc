import { describe, expect, it } from "vitest";
import {
  POINTS_PER_FOOD,
  createGame,
  setDirection,
  stepGame,
  togglePause,
} from "./snake";

describe("snake game core", () => {
  it("moves forward, grows on food, and prevents 180-degree turns", () => {
    let state = togglePause(createGame(10, () => 0));
    const head = state.snake[0]!;
    state = { ...state, food: { x: head.x + 1, y: head.y } };

    // Opposite direction (left while going right) is ignored
    state = setDirection(state, "left");
    expect(state.nextDirection).toBe("right");

    state = stepGame(state, () => 0);
    expect(state.score).toBe(POINTS_PER_FOOD);
    expect(state.snake.length).toBe(4);
    expect(state.occupied.size).toBe(4);
  });

  it("ends game on wall collision", () => {
    let state = togglePause(createGame(6, () => 0));
    for (let i = 0; i < 6; i++) {
      state = stepGame(state, () => 0);
    }
    expect(state.status).toBe("game-over");
  });

  it("ends game on self collision", () => {
    let state = togglePause(createGame(10, () => 0));
    state = {
      ...state,
      snake: [
        { x: 5, y: 5 },
        { x: 5, y: 6 },
        { x: 4, y: 6 },
        { x: 4, y: 5 },
        { x: 4, y: 4 },
      ],
      occupied: new Set(["5,5", "5,6", "4,6", "4,5", "4,4"]),
      direction: "up",
      nextDirection: "left",
      food: { x: 0, y: 0 },
    };
    state = stepGame(state, () => 0);
    expect(state.status).toBe("game-over");
  });
});
