import { defineExpression } from "./contract";

const figureEight = defineExpression({
  id: "mirror-eight",
  label: "Mirror a figure eight",
  category: "Creature Life",
  tags: "mirroring figure eight",
  duration: 1450,
  staticFrame: .3,
  effect: "halo",
  personality: "curiosity",
  particles: { count: 0 },
  eyes: "curious",
  beats: [
    { t: .12, x: 7, y: -7, gx: .45, gy: -.45, r: 4 },
    { t: .24, x: 14, y: 0, gx: .8, gy: 0, r: 6 },
    { t: .36, x: 7, y: 7, gx: .45, gy: .45, r: 4 },
    { t: .48, x: 0, y: 0, gx: 0, gy: 0, r: 0 },
    { t: .60, x: -7, y: -7, gx: -.45, gy: -.45, r: -4 },
    { t: .72, x: -14, y: 0, gx: -.8, gy: 0, r: -6 },
    { t: .84, x: -7, y: 7, gx: -.45, gy: .45, r: -4 },
  ],
});

const mantleBow = defineExpression({
  id: "mantle-bow",
  label: "Ceremonial bow",
  category: "Creature Life",
  tags: "mantle ceremony bow",
  duration: 1600,
  staticFrame: .52,
  effect: "halo",
  personality: "discipline",
  particles: { count: 0 },
  eyes: "focused",
  beats: [
    { t: .18, y: -4, r: -2, gy: -.2 },
    { t: .46, y: 16, sq: .11, r: 12, lid: .32, gy: .62, a: .3 },
    { t: .62, y: 15, sq: .11, r: 11, lid: .38, gy: .55, a: .24 },
    { t: .86, y: 1, sq: .01, r: 1, lid: .9, gy: .1 },
  ],
});

// A social performance has a readable anticipation, response and release.
const socialBow = defineExpression({
  id: "social-bow", label: "Reciprocal greeting", category: "Social", tags: "greeting notice bow",
  duration: 1450, staticFrame: .54, effect: "halo", personality: "social",
  eyes: "happy", mouth: "smile", particles: { count: 3 },
  beats: [
    { t: .12, x: 3, y: -4, gx: .55, lid: .95, a: .12 },
    { t: .34, x: 6, y: 8, r: 9, sq: .06, lid: .46, m: .5, a: .25 },
    { t: .54, x: 4, y: -10, r: -5, sq: -.07, lid: 1, m: .8, a: .55 },
    { t: .83, x: 0, y: 2, r: 2, sq: .03, lid: .82, m: .4, a: .24 },
  ],
});
const socialWag = defineExpression({
  id: "social-wag", label: "Cheeky hello", category: "Social", tags: "greeting playful wag",
  duration: 1380, staticFrame: .48, effect: "stars", personality: "playfulness",
  eyes: "playful", mouth: "grin", particles: { count: 4 },
  beats: [
    { t: .10, x: -3, y: 3, sq: .07, gx: .65, lid: .7 },
    { t: .25, x: 8, y: -15, r: 11, sq: -.1, lid: 1, m: .65, a: .48 },
    { t: .48, x: -7, y: -8, r: -12, gx: -.3, m: .8, a: .6 },
    { t: .66, x: 4, y: 4, r: 8, sq: .08, gx: .3, lid: .8, a: .3 },
    { t: .84, x: 0, y: -3, r: 0, sq: 0, gx: 0, lid: .9, a: .15 },
  ],
});
const socialInspect = defineExpression({
  id: "social-inspect", label: "Shared discovery", category: "Social", tags: "curiosity question discovery",
  duration: 1880, staticFrame: .64, effect: "ripples", personality: "curiosity",
  eyes: "curious", mouth: "smile", particles: { count: 4 },
  beats: [
    { t: .12, gx: .72, gy: -.3, lid: .95, a: .14 },
    { t: .32, x: 9, r: 9, gx: .85, gy: .4, sq: -.04, a: .33 },
    { t: .52, x: -6, r: -7, gx: -.7, gy: -.2, lid: .72 },
    { t: .64, x: 2, y: -12, r: 2, gx: 0, gy: 0, lid: 1, m: .8, a: .64 },
    { t: .84, x: 0, y: 2, r: 0, sq: .04, lid: .84, m: .5, a: .2 },
  ],
});
const socialEcho = defineExpression({
  id: "social-echo", label: "Your turn, my turn", category: "Social", tags: "reciprocity echo play",
  duration: 1560, staticFrame: .58, effect: "ripples", personality: "playfulness",
  eyes: "happy", mouth: "grin", particles: { count: 5 },
  beats: [
    { t: .13, y: 6, sq: .08, lid: .72, gx: .35, a: .15 },
    { t: .29, x: 7, y: -17, r: 7, sq: -.12, lid: 1, m: .9, a: .64 },
    { t: .43, x: 0, y: 4, r: 0, sq: .09, gx: 0, lid: .8, a: .24 },
    { t: .58, x: -7, y: -16, r: -7, sq: -.1, lid: 1, a: .65 },
    { t: .81, x: 0, y: 2, r: 0, sq: .02, lid: .86, m: .5, a: .22 },
  ],
});
const socialSettle = defineExpression({
  id: "social-settle", label: "Return to stillness", category: "Social", tags: "gentle quiet space",
  duration: 1900, staticFrame: .57, effect: "halo", personality: "discipline", interpretation: "measured",
  eyes: "sleepy", mouth: "smile", particles: { count: 0 },
  beats: [
    { t: .17, x: -3, y: 3, r: -3, sq: .03, lid: .7, a: .14 },
    { t: .38, x: 0, y: 6, r: 0, sq: .08, lid: .37, gx: 0, a: .25 },
    { t: .57, y: 2, sq: -.03, lid: .45, m: .35, a: .23 },
    { t: .83, y: 0, sq: 0, lid: .8, m: .2, a: .1 },
  ],
});
export const LIVING_CUES = [figureEight, mantleBow, socialBow, socialWag, socialInspect, socialEcho, socialSettle] as const;
