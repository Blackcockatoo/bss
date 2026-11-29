/** A short, presentation-only response to a player action. */
export type SceneCue = {
  expression: string;
  description: string;
  intensity?: number;
  duration?: number;
  direction?: -1 | 1;
};
