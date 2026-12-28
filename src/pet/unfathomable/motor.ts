import type { PerformanceSample } from "@/lib/expressions/take";
import { seededUnit } from "@/pet/movement/movementScheduler";
import type { MotorPlan } from "./brain";

// All distances are in the expression sampler's viewBox. The same movement
// reaches the native eye, wing and resonance adapters without changing anatomy.
const styles = {
  watch:       { reach: 3,  lift: 1, beats: 0,   sway: 1 },
  investigate: { reach: 13, lift: 3, beats: 0,   sway: 2 },
  play:        { reach: 8,  lift: 9, beats: 1.5, sway: 6 },
  echo:        { reach: 7,  lift: 6, beats: 2,   sway: 4 },
  settle:      { reach: 1,  lift: -3, beats: 0,  sway: .5 },
  share:       { reach: 9,  lift: 4, beats: 1,   sway: 3 },
} as const;

function bound(n: number, lo = 0, hi = 1) {
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : 0;
}
function smooth(n: number) {
  const x = bound(n);
  return x * x * (3 - 2 * x);
}

// Finite support and zero velocity at both ends, so a missed frame never
// leaves a spring running. The viewer can seek or skip frames deterministically.
function pulse(time: number, centre: number, radius: number) {
  return smooth(1 - Math.abs(time - centre) / radius);
}

export function composeMotion(sample: PerformanceSample, progress: number, pose: MotorPlan): PerformanceSample {
  const { cue, frame } = sample;
  if (!(progress > 0 && progress < 1) || (cue.source !== "ambient" && cue.source !== "touch")) return sample;
  const style = styles[pose.intent];
  if (!style) return sample;
  const energy = bound(pose.arousal);
  const fatigue = bound(pose.fatigue);
  const confidence = bound(pose.confidence);
  const calm = pose.intent === "settle";
  const x = bound(pose.x, -1, 1), y = bound(pose.y, -1, 1);
  const side = pose.side === -1 ? -1 : 1;
  // The carried asymmetry stays recognisable throughout a session. Turn
  // variance shifts the timing and curvature, never the target of attention.
  const bias = seededUnit(pose.seed, 0, 47) * 2 - 1;
  const flourish = seededUnit(pose.seed, pose.turn, 53) * 2 - 1;
  const shift = seededUnit(pose.seed, pose.turn, 59) * 2 - 1;
  const strength = (.54 + energy * .48) * (1 - fatigue * .57) * (.92 + .13 * flourish) *
    bound(cue.intensity, .45, 1.2) * (calm ? .52 : 1);
  const tempo = bound(pose.tempo, .7, 1.4);
  // Warp the middle of the trajectory while leaving both endpoints fixed.
  const t = progress + (.26 * (tempo - 1) + .07 * shift - .09 * fatigue) * Math.sin(Math.PI * progress);
  const phase = Number.isFinite(pose.phase) ? pose.phase % (2 * Math.PI) : 0;
  const look = smooth(t / .115) * smooth((1 - t) / .36);
  const body = smooth((t - .08) / .27) * smooth((1 - t) / .33);
  const dip = pulse(t, .18, .11);
  const land = pulse(t, .74, .14);
  const spring = pulse(t, .86, .12);
  const sway = Math.sin(phase + t * 2 * Math.PI * style.beats);
  const breath = Math.sin(phase + t * Math.PI * (1.2 + energy)) * body;
  const reach = (body - dip * .42 - spring * .16) * style.reach * (.48 + .55 * confidence);
  const lift = style.lift * (pulse(t, .43, .29) + .25 * spring - .35 * (dip + land));
  const lean = x * reach + side * body * (2.6 * bias + 2 * flourish + style.sway * sway);
  const height = y * reach * .48 - lift + 2.3 * breath + fatigue * body * 3;
  // Delay the loose parts relative to the torso. Evolved reads lag.y as
  // wing spread/fold and lag.angle as head tilt. Geometry reads aura.
  const trail = pulse(t, .54, .29) - pulse(t, .43, .29);
  const glance = look * (calm ? .21 : .65 + confidence * .2);
  const blink = pulse(t, .66 + .13 * shift, .072) * (.28 + fatigue * .36);
  const turn = lean * .53 + side * style.sway * trail;
  // Keep continuous spins in catalogue performances, tapering the added
  // tilt to zero as the base angle approaches the ordinary 35° limit.
  const headroom = bound((35 - Math.abs(frame.angle)) / 10);
  return { ...sample, frame: {
    ...frame,
    x: bound(frame.x + lean * strength, -40, 40),
    y: bound(frame.y + height * strength, -45, 34),
    angle: frame.angle + bound(turn * strength, -10, 10) * headroom,
    squash: bound(frame.squash + strength * (.047 * (dip + land) - .005 * lift + .019 * breath), -.25, .25),
    scale: bound(frame.scale + strength * (.016 * breath + .022 * body * confidence), .8, 1.1),
    gazeX: bound(frame.gazeX + (x - frame.gazeX) * glance, -1, 1),
    gazeY: bound(frame.gazeY + (y - frame.gazeY) * glance, -1, 1),
    lid: bound(frame.lid + .09 * energy * look - .15 * body * fatigue - blink, .04, 1.2),
    mouth: bound(frame.mouth + body * (bound(pose.valence) - .5) * .29, -1, 1),
    aura: bound(frame.aura + strength * (.11 * breath + body * (.09 + .18 * bound(pose.familiarity)))),
    lag: {
      x: bound(frame.lag.x - strength * x * trail * style.reach, -10, 10),
      y: bound(frame.lag.y + strength * (style.lift * trail + 1.7 * breath), -10, 10),
      angle: bound(frame.lag.angle - strength * (trail * side * style.sway + lean * .28), -12, 12),
    },
  } };
}
