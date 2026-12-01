import { sampleMath, type MathSignature } from "./core";
import { testBridge, validProjectValues, type ProjectValues } from "./projects";

export const CREEK_PATH = "/app/living-habitats";
export const BRIDGE_FORGE_PATH = "/project-forge?build=bridge#math-projects";
export const CREEK_GARDEN_PATH = "/app/world-lab?world=garden";

type Habitat = {
  bridge: ProjectValues | null;
  familiar: boolean;
  seed: "unseen" | "found" | "planted";
};
export const emptyHabitat: Habitat = { bridge: null, familiar: false, seed: "unseen" };
type HabitatAction =
  | { type: "place"; bridge: ProjectValues }
  | { type: "cross"; bridge: ProjectValues }
  | { type: "collect" }
  | { type: "plant" }
  | { type: "clear-discoveries" };

const keyFor = (petId: string) => `metapet:habitat:v1:${petId}`;
const sameBridge = (a: ProjectValues | null, b: ProjectValues) => a?.every((value, i) => value === b[i]) ?? false;

export function habitatStep(state: Habitat, action: HabitatAction): Habitat {
  switch (action.type) {
    case "place":
      return sameBridge(state.bridge, action.bridge) ? state : { ...state, bridge: action.bridge, familiar: false };
    case "cross":
      return sameBridge(state.bridge, action.bridge) && testBridge(action.bridge).holds
        ? { ...state, familiar: true } : state;
    case "collect":
      return state.familiar && state.seed === "unseen" ? { ...state, seed: "found" } : state;
    case "plant":
      return state.seed === "found" ? { ...state, seed: "planted" } : state;
    case "clear-discoveries":
      return { ...emptyHabitat, bridge: state.bridge };
  }
}

export function readHabitat(petId: string): Habitat {
  try {
    const saved = JSON.parse(localStorage.getItem(keyFor(petId)) ?? "null");
    if (!saved || !validProjectValues(saved.bridge, "bridge")) return emptyHabitat;
    return {
      bridge: saved.bridge,
      familiar: saved.familiar === true && testBridge(saved.bridge).holds,
      seed: saved.seed === "found" || saved.seed === "planted" ? saved.seed : "unseen",
    };
  } catch { return emptyHabitat; }
}

/** Read again at the point of writing so a newer bridge wins over an older test. */
export function updateHabitat(petId: string, action: HabitatAction): Habitat | null {
  const previous = readHabitat(petId);
  const next = habitatStep(previous, action);
  if (next === previous) return previous;
  try {
    localStorage.setItem(keyFor(petId), JSON.stringify(next));
    return next;
  } catch { return null; }
}

export function creekWalk(signature: MathSignature) {
  const bounces = sampleMath(signature.seed, signature.symmetry) >= .5;
  const duration = Math.round(signature.periodMs * (bounces ? .60 : .75));
  const steps = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const phase = Math.PI * t * signature.symmetry;
    const lift = Math.abs(Math.sin(phase)) * (bounces ? 12 : 3) * Math.sin(Math.PI * t);
    return { left: `${14 + t * 72}%`, transform: `translate(-50%, ${-lift.toFixed(2)}px)` };
  });
  return { bounces, duration, steps };
}
