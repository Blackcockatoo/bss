export const PHYSICS_STEP = 1 / 120;
export const MAX_PHYSICS_STEPS = 12 / PHYSICS_STEP;
export const GATE_END = 12;
export const WEIGHT_END = 3;
export const GATE_LOAD = 3;
export const HAND_LOAD = 2;
export const RELAY_LOAD = 3;

export type PhysicsSetup =
  | { scene: "garden"; pivot: number; weight: number; pressed: boolean }
  | { scene: "vimana"; bank: number; strapped: boolean }
  | { scene: "relay"; counterweight: number; released: boolean };

export function initialSetup(scene: PhysicsSetup["scene"]): PhysicsSetup {
  switch (scene) {
    case "garden": return { scene, pivot: 7, weight: 1, pressed: false };
    case "vimana": return { scene, bank: 0, strapped: false };
    case "relay": return { scene, counterweight: 2, released: false };
  }
}

export type PhysicsFrame = {
  angle: number;
  angularVelocity: number;
  position: number;
  velocity: number;
};

export function initialFrame(scene: PhysicsSetup["scene"]): PhysicsFrame {
  return { angle: 0, angularVelocity: 0, position: scene === "vimana" ? .5 : 0, velocity: 0 };
}

export function leverTorques(setup: Extract<PhysicsSetup, { scene: "garden" }>) {
  return {
    input: (setup.weight + (setup.pressed ? HAND_LOAD : 0)) * (setup.pivot - WEIGHT_END),
    load: GATE_LOAD * (GATE_END - setup.pivot),
  };
}

export function gateOpening(pivot: number, angle: number) {
  return Math.min(1, Math.sin(angle) * (GATE_END - pivot) / 1.25);
}

function move(position: number, velocity: number, acceleration: number) {
  const nextVelocity = velocity + acceleration * PHYSICS_STEP;
  const next = position + nextVelocity * PHYSICS_STEP;
  if (next < 0) return { position: 0, velocity: 0 };
  if (next > 1) return { position: 1, velocity: 0 };
  return { position: next, velocity: nextVelocity };
}

export function stepPhysics(setup: PhysicsSetup, frame: PhysicsFrame): PhysicsFrame {
  switch (setup.scene) {
    case "garden": {
      const { input, load } = leverTorques(setup);
      const angularAcceleration = .9 * (input - load) * Math.cos(frame.angle) -
        19 * frame.angle - 7 * frame.angularVelocity;
      const angularVelocity = frame.angularVelocity + angularAcceleration * PHYSICS_STEP;
      const nextAngle = frame.angle + angularVelocity * PHYSICS_STEP;
      const angle = Math.max(0, Math.min(.48, nextAngle));
      const flow = Math.max(0, gateOpening(setup.pivot, angle) - .25);
      return {
        ...move(frame.position, frame.velocity, flow * 5 - 3 * frame.velocity),
        angle,
        angularVelocity: angle === nextAngle ? angularVelocity : 0,
      };
    }
    case "vimana": {
      if (setup.strapped) return { ...frame, velocity: 0 };
      const force = Math.sin(setup.bank * Math.PI / 180) * 3;
      const slidingForce = Math.sign(force) * Math.max(0, Math.abs(force) - .3);
      return { ...frame, ...move(frame.position, frame.velocity, slidingForce - 2.2 * frame.velocity) };
    }
    case "relay": {
      if (!setup.released) return { ...frame, velocity: 0 };
      const imbalance = (setup.counterweight - RELAY_LOAD) / (setup.counterweight + RELAY_LOAD);
      return { ...frame, ...move(frame.position, frame.velocity, 4 * imbalance - 2 * frame.velocity) };
    }
  }
}
