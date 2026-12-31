export type Direction = "up" | "down" | "left" | "right";
export type GameStatus = "idle" | "running" | "paused" | "game-over";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface GameState {
  readonly gridSize: number;
  readonly snake: readonly Point[];
  readonly occupied: ReadonlySet<string>;
  readonly direction: Direction;
  readonly nextDirection: Direction;
  readonly food: Point;
  readonly score: number;
  readonly status: GameStatus;
}

export const GRID_SIZE = 24;
export const INITIAL_LENGTH = 3;
export const TICK_MS = 120;
export const POINTS_PER_FOOD = 10;
export const MAX_SCORE =
  (GRID_SIZE * GRID_SIZE - INITIAL_LENGTH) * POINTS_PER_FOOD;

const VECTORS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const keyOf = (p: Point): string => `${p.x},${p.y}`;

const isOpposite = (a: Direction, b: Direction): boolean =>
  VECTORS[a].x + VECTORS[b].x === 0 && VECTORS[a].y + VECTORS[b].y === 0;

function spawnFood(
  occupied: ReadonlySet<string>,
  gridSize: number,
  rng: () => number,
): Point | null {
  const free: Point[] = [];
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!occupied.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(rng() * free.length)]!;
}

export function createGame(gridSize = GRID_SIZE, rng = Math.random): GameState {
  const mid = Math.floor(gridSize / 2);
  const snake: Point[] = Array.from({ length: INITIAL_LENGTH }, (_, i) => ({
    x: mid - i,
    y: mid,
  }));
  const occupied = new Set(snake.map(keyOf));
  const food = spawnFood(occupied, gridSize, rng) ?? snake[0]!;
  return {
    gridSize,
    snake,
    occupied,
    direction: "right",
    nextDirection: "right",
    food,
    score: 0,
    status: "idle",
  };
}

export function setDirection(state: GameState, dir: Direction): GameState {
  if (state.status === "game-over" || isOpposite(state.direction, dir)) {
    return state;
  }
  return { ...state, nextDirection: dir };
}

export function togglePause(state: GameState): GameState {
  if (state.status === "running") return { ...state, status: "paused" };
  if (state.status === "paused" || state.status === "idle") {
    return { ...state, status: "running" };
  }
  return state;
}

/**
 * Advance one game tick using Queue + HashSet O(1) collision (LeetCode 353 pattern).
 * Tail is vacated before self-collision check when not eating so chasing the tail is legal.
 */
export function stepGame(state: GameState, rng = Math.random): GameState {
  if (state.status !== "running") return state;

  const direction = state.nextDirection;
  const vec = VECTORS[direction];
  const head = state.snake[0]!;
  const nextHead: Point = { x: head.x + vec.x, y: head.y + vec.y };

  if (
    nextHead.x < 0 ||
    nextHead.y < 0 ||
    nextHead.x >= state.gridSize ||
    nextHead.y >= state.gridSize
  ) {
    return { ...state, direction, status: "game-over" };
  }

  const ate = nextHead.x === state.food.x && nextHead.y === state.food.y;
  const occupied = new Set(state.occupied);
  if (!ate) {
    occupied.delete(keyOf(state.snake.at(-1)!));
  }

  const headKey = keyOf(nextHead);
  if (occupied.has(headKey)) {
    return { ...state, direction, status: "game-over" };
  }

  occupied.add(headKey);
  const snake = ate
    ? [nextHead, ...state.snake]
    : [nextHead, ...state.snake.slice(0, -1)];

  if (!ate) {
    return { ...state, snake, occupied, direction };
  }

  const nextFood = spawnFood(occupied, state.gridSize, rng);
  return {
    ...state,
    snake,
    occupied,
    direction,
    food: nextFood ?? nextHead,
    score: state.score + POINTS_PER_FOOD,
    status: nextFood === null ? "game-over" : "running",
  };
}
