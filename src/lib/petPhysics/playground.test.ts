import { describe, expect, it } from "vitest";
import { advanceOrb, beginOrb, field, habitats, type Habitat, type Launch } from "./playground";

function run(habitat: Habitat, launch: Launch) {
  let orb = beginOrb(launch);
  for (let step = 0; step < 1_450 && !orb.settled; step++) {
    orb = advanceOrb(orb, habitat);
    expect(orb.x).toBeGreaterThanOrEqual(field.radius);
    expect(orb.y).toBeGreaterThanOrEqual(field.radius);
    expect(orb.x).toBeLessThanOrEqual(field.width - field.radius);
    expect(orb.y).toBeLessThanOrEqual(field.height - field.radius);
  }
  return orb;
}

describe("pet playground", () => {
  it("gives the same drop a higher first bounce on the spring deck", () => {
    const drop = { height: 2, speed: 0, angle: 0 };
    const garden = run(habitats[0], drop);
    const spring = run(habitats[2], drop);
    expect(garden.firstBounceHeight).toBeCloseTo(2 * .45 ** 2, 1);
    expect(spring.firstBounceHeight).toBeCloseTo(2 * .8 ** 2, 1);
    expect(spring.firstBounceHeight).toBeGreaterThan(garden.firstBounceHeight);
    expect(garden.settled && spring.settled).toBe(true);
  });

  it("lets the same low launch travel farther before landing at low gravity", () => {
    const launch = { height: 1, speed: 2, angle: 0 };
    const garden = run(habitats[0], launch);
    const moon = run(habitats[1], launch);
    expect(moon.landing).toBeGreaterThan(garden.landing!);
    expect(moon.landingTime).toBeGreaterThan(garden.landingTime!);
  });

  it("counts only floor landings on the target", () => {
    const garden = habitats[0];
    expect(run(garden, { height: 1, speed: 0, angle: 0 }).hitTarget).toBe(false);
    expect(run(garden, { height: 1, speed: 6, angle: 30 }).hitTarget).toBe(true);
  });

  it("credits an orb that rolls onto the pad and stops there", () => {
    const garden = habitats[0];
    const rolled = run(garden, { height: 2, speed: 4, angle: -35 });
    expect(rolled.settled).toBe(true);
    expect(Math.abs(rolled.x - garden.target)).toBeLessThanOrEqual(.42);
    expect(rolled.stoppedOnTarget).toBe(true);
    expect(rolled.hitTarget).toBe(true);
  });

  it("does not credit an orb that rests beside the pad", () => {
    const garden = habitats[0];
    for (const launch of [{ height: 1, speed: 0, angle: 0 }, { height: .5, speed: 1, angle: 0 }]) {
      const orb = run(garden, launch);
      expect(Math.abs(orb.x - garden.target)).toBeGreaterThan(.42);
      expect(orb.hitTarget || orb.stoppedOnTarget).toBe(false);
    }
  });

  it("settles every slider launch in every habitat before the 12 second cap", () => {
    for (const habitat of habitats) for (let height = .5; height <= 3; height += .5)
      for (let angle = -35; angle <= 65; angle += 5) for (let speed = 0; speed <= 9; speed++) {
        let orb = beginOrb({ height, angle, speed });
        while (!orb.settled) orb = advanceOrb(orb, habitat);
        expect(orb.time).toBeLessThan(12);
      }
  });
});
