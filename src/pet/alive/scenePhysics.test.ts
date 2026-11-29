import { describe, expect, it } from "vitest";
import {
  gateOpening, initialFrame, leverTorques, MAX_PHYSICS_STEPS, stepPhysics,
  type PhysicsFrame, type PhysicsSetup,
} from "./scenePhysics";

function settle(setup: PhysicsSetup, startingFrame: PhysicsFrame = initialFrame(setup.scene)) {
  let frame = startingFrame;
  for (let step = 0; step < MAX_PHYSICS_STEPS; step++) {
    frame = stepPhysics(setup, frame);
  }
  return frame;
}

describe("interactive environment mechanics", () => {
  it("uses the pivot to change the actual torques, opening the gate and floating the leaf", () => {
    const setup = { scene: "garden", pivot: 7, weight: 1, pressed: true } as const;
    expect(leverTorques(setup)).toEqual({ input: 12, load: 15 });
    expect(settle(setup).position).toBe(0);

    const adjusted = { ...setup, pivot: 8 };
    expect(leverTorques(adjusted)).toEqual({ input: 15, load: 12 });
    const open = settle(adjusted);
    expect(gateOpening(adjusted.pivot, open.angle)).toBeGreaterThan(.25);
    expect(open.position).toBe(1);

    const closed = settle({ ...adjusted, pressed: false }, open);
    expect(closed.angle).toBe(0);
    expect(closed.position).toBe(1);
  });

  it("lets the crate slide both directions and holds it wherever the strap was fastened", () => {
    const setup = { scene: "vimana", bank: 25, strapped: false } as const;
    const right = settle(setup);
    expect(right.position).toBe(1);

    const strapped = settle({ ...setup, bank: -25, strapped: true }, right);
    expect(strapped.position).toBe(1);
    const left = settle({ ...setup, bank: -25 }, strapped);
    expect(left.position).toBe(0);
  });

  it("requires an imbalance and an open brake to raise the relay receiver", () => {
    const setup = { scene: "relay", counterweight: 4, released: false } as const;
    expect(settle(setup).position).toBe(0);
    expect(settle({ ...setup, counterweight: 3, released: true }).position).toBe(0);

    const raised = settle({ ...setup, released: true });
    expect(raised.position).toBe(1);
    expect(settle({ ...setup, counterweight: 2 }, raised).position).toBe(1);
    expect(settle({ ...setup, counterweight: 2, released: true }, raised).position).toBe(0);
  });
});
