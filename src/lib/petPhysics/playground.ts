export const field = { width: 8, height: 4.5, radius: .18, launchX: 1.1 } as const;

export const habitats = [
  { id: "garden", name: "Moonlit Garden", gravity: 9.8, bounce: .45, grip: 4, target: 5.8, image: "garden" },
  { id: "moon", name: "Low-Gravity Relay", gravity: 1.6, bounce: .45, grip: 4, target: 6.5, image: "relay" },
  { id: "spring", name: "Spring Deck", gravity: 9.8, bounce: .8, grip: 1.5, target: 6, image: "relay" },
] as const;

export type Habitat = (typeof habitats)[number];
export type Launch = { height: number; angle: number; speed: number };
export type Orb = {
  x: number; y: number; vx: number; vy: number; time: number;
  bounces: number; landing: number | null; landingTime: number | null; firstBounceHeight: number;
  hitTarget: boolean; settled: boolean;
  /** The orb never bounced on the pad but rolled onto it and came to rest there. */
  stoppedOnTarget: boolean;
};

export const physicsStep = 1 / 120;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function beginOrb(launch: Launch): Orb {
  const radians = launch.angle * Math.PI / 180;
  return {
    x: field.launchX, y: launch.height + field.radius,
    vx: launch.speed * Math.cos(radians), vy: launch.speed * Math.sin(radians),
    time: 0, bounces: 0, landing: null, landingTime: null, firstBounceHeight: 0, hitTarget: false, settled: false, stoppedOnTarget: false,
  };
}

export function advanceOrb(orb: Orb, habitat: Habitat): Orb {
  if (orb.settled) return orb;
  const dt = physicsStep;
  const time = orb.time + dt;
  let vx = orb.vx;
  let vy = orb.vy - habitat.gravity * dt;
  let x = orb.x + vx * dt;
  let y = orb.y + (orb.vy + vy) * .5 * dt;
  let { bounces, landing, landingTime, firstBounceHeight, hitTarget } = orb;
  if (x < field.radius || x > field.width - field.radius) {
    x = clamp(x, field.radius, field.width - field.radius);
    vx *= -.55;
  }
  if (y > field.height - field.radius) {
    y = field.height - field.radius;
    vy *= -.55;
  }
  if (bounces === 1) firstBounceHeight = Math.max(firstBounceHeight, y - field.radius);
  if (y <= field.radius) {
    y = field.radius;
    if (orb.y > field.radius) {
      bounces++;
      landing ??= x;
      landingTime ??= time;
      if (onTarget(x, habitat)) hitTarget = true;
      vy = -vy * habitat.bounce;
      vx *= .86;
    }
    const minimumBounce = Math.sqrt(2 * habitat.gravity * .025);
    if (vy < minimumBounce) {
      vy = 0;
      vx *= Math.exp(-habitat.grip * dt);
    }
  }
  const settled = (y === field.radius && vy === 0 && Math.abs(vx) < .04) || time >= 12;
  // Rolling along the floor and stopping on the pad also counts, like a putt dropping.
  const stoppedOnTarget = settled && !hitTarget && y === field.radius && onTarget(x, habitat);
  if (stoppedOnTarget) hitTarget = true;
  return { x, y, vx, vy, time, bounces, landing, landingTime, firstBounceHeight, hitTarget, settled, stoppedOnTarget };
}

/** The gold pad is drawn 0.84 m wide, centred on the habitat's target. */
export const targetHalfWidth = .42;
export function onTarget(x: number, habitat: Habitat) {
  return Math.abs(x - habitat.target) <= targetHalfWidth;
}
