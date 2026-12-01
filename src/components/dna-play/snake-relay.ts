export const COLUMNS = 9;
export const ROWS = 7;
export const START = [29, 28, 27];
export const STARTER_TRAIL = [31, 33, 15, 12];
export const TRAIL_LIMIT = 8;

export const DIRECTIONS = {
  ArrowUp: { x: 0, y: -1, mark: "↑", name: "Up" },
  ArrowLeft: { x: -1, y: 0, mark: "←", name: "Left" },
  ArrowDown: { x: 0, y: 1, mark: "↓", name: "Down" },
  ArrowRight: { x: 1, y: 0, mark: "→", name: "Right" },
} as const;
export type Direction = keyof typeof DIRECTIONS;
export type Relay = {
  snake: number[];
  remaining: number[];
  collected: number[];
  status: "drive" | "bump" | "win";
};

export function startRelay(trail: number[]): Relay {
  return { snake: START, remaining: trail, collected: [], status: "drive" };
}

export function steer(relay: Relay, direction: Direction): Relay {
  if (relay.status !== "drive") return relay;
  const [head, neck] = relay.snake;
  const { x, y } = DIRECTIONS[direction];
  const column = head % COLUMNS + x;
  const row = Math.floor(head / COLUMNS) + y;
  if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) {
    return { ...relay, status: "bump" };
  }

  const next = row * COLUMNS + column;
  if (next === neck) return relay;
  const eats = relay.remaining.includes(next);
  const body = eats ? relay.snake : relay.snake.slice(0, -1);
  if (body.includes(next)) return { ...relay, status: "bump" };
  const remaining = eats ? relay.remaining.filter(cell => cell !== next) : relay.remaining;

  return {
    snake: [next, ...body],
    remaining,
    collected: eats ? [...relay.collected, next] : relay.collected,
    status: remaining.length ? "drive" : "win",
  };
}
