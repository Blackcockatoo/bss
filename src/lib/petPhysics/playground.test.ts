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
});
