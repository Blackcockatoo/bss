import type { PersonalityTraits } from "@/genome/types";
import { sampleMath, TAU } from "@/lib/moss60/living/core";
import { createBrain } from "./brain";

export type ElementKind = "light" | "rain" | "stone" | "seed";
export type Point = { x: number; y: number };
type Offering = Point & { kind: Exclude<ElementKind, "rain">; born: number; visitors: number };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function swimmer(seed: number, personality: PersonalityTraits, index: number) {
  const genome = index ? Math.floor(sampleMath(seed, 20 + index) * 2 ** 32) : seed;
  const traits = index ? {
    ...personality, energy: sampleMath(genome, 1) * 100,
    curiosity: sampleMath(genome, 2) * 100, playfulness: sampleMath(genome, 3) * 100,
    social: sampleMath(genome, 4) * 100, independence: sampleMath(genome, 5) * 100,
  } : personality;
  const brain = createBrain(genome, traits);
  const choice = brain.step({ dt: 1, energy: 80, mood: 70, signal: "light" });
  return {
    index, brain, choice, x: [0, -.57, .57][index], y: [.42, -.1, .04][index],
    vx: 0, vy: 0, gazeX: 0, gazeY: 0, wake: 0,
    phase: TAU * sampleMath(genome, 7), pace: 2 + .7 * sampleMath(genome, 9),
    sociability: .35 + traits.social * .006, flavour: sampleMath(genome, 11),
    target: { x: 0, y: 0 }, response: false, lastPeer: -1000,
  };
}

export function createDream(seed: number, personality: PersonalityTraits) {
  const school = [0, 1, 2].map(index => swimmer(seed, personality, index));
  const objects: Offering[] = [{ x: .12, y: -.03, born: 0, kind: "seed", visitors: 0 }];
  return {
    seed, school, objects, frame: 0, rain: false, blooms: 0, echoes: 0, meetings: 0,
    bloom: { x: 0, y: 0, born: -1000 }, ripple: { x: 0, y: 0, born: -1000 },
  };
}
export type Dream = ReturnType<typeof createDream>;
export type Swimmer = Dream["school"][number];

export function place(world: Dream, kind: ElementKind, x: number, y: number) {
  if (kind === "rain") {
    world.rain = !world.rain;
    return;
  }
  const point = { x: clamp(x, -.92, .92), y: clamp(y, -.92, .92) };
  world.ripple = { ...point, born: world.frame };
  if (world.objects.length === 6) world.objects.shift();
  world.objects.push({ ...point, born: world.frame, kind, visitors: 0 });
}

/** Each decision observes the same previous school pose. Movement is integrated after decisions. */
function choose(w: Dream, a: Swimmer, time: number, coupling: boolean) {
  let peer = w.school[(a.index + 1) % 3];
  for (const other of w.school) if (other !== a && distance(a, other) < distance(a, peer)) peer = other;
  const nearPeer = distance(a, peer) < .78;
  const item = w.objects.reduce<Offering | undefined>((best, q) => {
    const value = (o: Offering) => distance(a, o) + (w.frame - o.born) / 700 + (o.visitors & (1 << a.index) ? .9 : 0);
    return !best || value(q) < value(best) ? q : best;
  }, undefined);
  const schoolPulse = coupling && nearPeer && w.frame - peer.lastPeer < 29 && !peer.response;
  const focus = item ?? peer;
  const signal = schoolPulse ? "rhythm" : item?.kind ?? (w.rain ? "rain" : nearPeer ? "peer" : "still");
  a.choice = a.brain.step({
    dt: 1, energy: 63 + 20 * Math.sin(time * .12 + a.index), mood: w.rain ? 56 : 78, signal,
    x: clamp(focus.x - a.x, -1, 1), y: clamp(focus.y - a.y, -1, 1), strength: nearPeer ? .7 : .45,
  });
  const { intent, pose } = a.choice;
  const orbit = a.phase + pose.side * a.index * TAU / 3;
  const driftX = .72 * Math.sin(.48 * time + a.flavour * TAU + a.index);
  const driftY = .18 + .4 * Math.sin(.31 * time + pose.phase + a.index);
  // A stone parts the school. Its lee becomes a calmer place to recover during rain.
  if (item?.kind === "stone") {
    const away = Math.atan2(a.y - item.y, a.x - item.x);
    const reach = w.rain && intent === "settle" ? .24 : .63;
    a.target = { x: item.x + reach * Math.cos(away), y: item.y + reach * Math.sin(away) };
  } else if (intent === "settle") {
    a.target = { x: a.x * .85, y: .58 };
  } else if (item && !(item.visitors & (1 << a.index))) {
    const radius = intent === "watch" ? .23 : .09;
    a.target = { x: item.x + radius * Math.sin(orbit), y: item.y + radius * Math.cos(orbit) };
  } else if (intent === "share" || intent === "echo" || schoolPulse) {
    a.target = { x: peer.x + Math.cos(orbit) * .38, y: peer.y + Math.sin(orbit) * .38 };
  } else {
    a.target = { x: driftX, y: driftY };
  }
  a.target.x = clamp(a.target.x, -.78, .78);
  a.target.y = clamp(a.target.y, -.28, .66);
}

/** Run at 30 fixed ticks/s. All counters except time are observational, never reward currency. */
export function tickDream(w: Dream, coupling = true) {
  w.frame++;
  const time = w.frame / 30;
  if (w.frame % 285 === 0 && !w.objects.some(o => w.frame - o.born < 210)) {
    const n = w.frame / 285;
    place(w, n % 3 ? "seed" : "light", sampleMath(w.seed, n + 400) * 1.25 - .625, .08 + .35 * sampleMath(w.seed, n + 800));
  }
  for (let i = w.objects.length - 1; i >= 0; --i) {
    const o = w.objects[i];
    if (w.frame - o.born > (o.kind === "seed" ? 340 : 530)) { w.objects.splice(i, 1); continue; }
    const floor = o.kind === "stone" ? .74 : o.kind === "seed" ? .28 : -.08;
    o.y += (floor - o.y) * (o.kind === "stone" ? .06 : .016);
    if (o.kind === "light") o.x = clamp(o.x + .004 * Math.cos(time + i), -.85, .85);
    if (o.kind === "stone") continue;
    for (const fish of w.school) {
      if (distance(fish, o) < .235 && !(o.visitors & (1 << fish.index))) {
        o.visitors |= 1 << fish.index;
        fish.wake = 1;
        w.meetings++;
      }
    }
    // A bud opens only if all three individuals independently reached it in time.
    if (o.kind === "seed" && o.visitors === 7) {
      w.blooms++;
      w.bloom = { x: o.x, y: o.y, born: w.frame };
      o.kind = "light";
      o.born = w.frame;
    }
  }
  for (const a of w.school) if (w.frame === 1 || w.frame % 30 === a.index * 10) choose(w, a, time, coupling);
  for (const a of w.school) {
    const { pose, intent } = a.choice;
    let dx = a.target.x - a.x, dy = a.target.y - a.y, entrainment = 0;
    a.gazeX += .13 * (clamp(dx * 5, -1, 1) - a.gazeX);
    a.gazeY += .13 * (clamp(dy * 5, -1, 1) - a.gazeY);
    for (const b of w.school) {
      if (a === b) continue;
      const d = Math.max(.001, distance(a, b));
      const push = Math.max(0, .43 - d) * 2.7 / d;
      dx += (a.x - b.x) * push;
      dy += (a.y - b.y) * push;
      // Only nearby peers can influence the pulse. Echoes cannot trigger more echoes.
      if (coupling && d < .92) {
        entrainment += (1 - d / .92) * Math.sin(b.phase - a.phase);
        if (!b.response && w.frame - b.lastPeer === 8 + a.index * 2 && w.frame - a.lastPeer > 32) {
          a.wake = 1; a.lastPeer = w.frame; a.response = true;
          w.echoes++;
        }
      }
    }
    a.phase += (a.pace * pose.tempo + .29 * a.sociability * entrainment) / 30;
    if (a.phase >= TAU) {
      a.phase -= TAU;
      if (w.frame - a.lastPeer > 38) {
        a.wake = .7; a.lastPeer = w.frame; a.response = false;
      }
    }
    const effort = intent === "settle" ? .18 : .61 + pose.arousal * .65;
    const swirl = intent === "play" ? .18 : .036;
    a.vx += ((dx + swirl * Math.cos(a.phase)) * effort - a.vx) * .104;
    a.vy += ((dy + swirl * Math.sin(a.phase)) * effort - a.vy) * .104;
    a.x = clamp(a.x + clamp(a.vx, -.58, .58) / 30, -.8, .8);
    a.y = clamp(a.y + clamp(a.vy, -.58, .58) / 30, -.29, .68);
    a.wake *= .91;
  }
  // Resolve residual body overlap after momentum, including close approaches in a corner.
  for (let pass = 0; pass < 3; ++pass) for (const a of w.school) for (const b of w.school) {
    if (b.index <= a.index) continue;
    const d = distance(a, b);
    if (d >= .295) continue;
    const dx = d ? (a.x - b.x) / d : 1, dy = d ? (a.y - b.y) / d : 0;
    const correction = (.295 - d) * .5;
    a.x = clamp(a.x + dx * correction, -.8, .8);
    b.x = clamp(b.x - dx * correction, -.8, .8);
    a.y = clamp(a.y + dy * correction, -.29, .68);
    b.y = clamp(b.y - dy * correction, -.29, .68);
  }
}
