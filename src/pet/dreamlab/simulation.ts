/* eslint-disable prefer-const, @typescript-eslint/no-unused-expressions -- line-for-line port of the compiled Dream laboratory build. */
// Dream laboratory simulation, ported from Tom's compiled offline "Dream laboratory"
// build (the only copy of it; no source exists in this repo). The logic is kept
// line-for-line so the same group always behaves the same way. The seeded sampler
// is the existing Moss60 `sampleMath`, which uses identical constants.
import { sampleMath } from "@/lib/moss60/living/core";

const TAU = 2 * Math.PI;
const G = sampleMath;
const df = Object.freeze({
		hello: 0,
		play: 0,
		discover: 0,
		quiet: 0,
		rhythm: 0,
		light: 0,
		stone: 0,
		seed: 0,
	}),
	hS = Object.keys(df);
const sr = ["watch", "investigate", "play", "echo", "settle", "share"];
const ka = (a, e = 0, t = 1) =>
		Number.isFinite(a) ? Math.min(t, Math.max(e, a)) : e,
	se = (a, e, t, l) => ka(a + (e - a) * (1 - Math.exp(-t / l))),
	ue = (a) => ka(a / 100),
	ir = () => ({
		watch: 0,
		investigate: 0,
		play: 0,
		echo: 0,
		settle: 0,
		share: 0,
	}),
	EL = {
		watch: ["curious", "focus", "stargazing", "think", "question"],
		investigate: [
			"social-inspect",
			"explore",
			"discovery",
			"orbit",
			"experiment",
		],
		play: ["social-wag", "cheeky", "stretching", "wink", "dance", "zoomies"],
		echo: ["social-echo", "resonance", "spiral", "mirror-eight"],
		settle: ["social-settle", "lotus", "peace", "shimmer", "moonbeam"],
		share: ["social-bow", "high-five", "shimmer", "hello", "welcome"],
	};
function HL(a) {
	switch (a) {
		case "tap":
		case "hello":
			return "hello";
		case "play":
		case "double-tap":
			return "play";
		case "stroke":
		case "hold":
		case "quiet":
			return "quiet";
		case "discover":
		case "shape":
			return "discover";
		case "light":
		case "seed":
		case "rhythm":
		case "stone":
			return a;
	}
}
function rr() {
	return {
		affect: {
			valence: 0.55,
			arousal: 0.29,
			novelty: 0.55,
			confidence: 0.4,
			curiosity: 0.56,
			playfulness: 0.45,
			fatigue: 0.16,
			receptivity: 0.5,
			familiarity: 0.1,
			interest: 0.48,
		},
		x: 0,
		y: 0,
		turn: 0,
		phase: 0,
		effort: 0,
		pulse: 0,
		objectPull: 0,
		partner: 0,
		last: "still",
		before: "still",
		lastCue: "",
		penultimateCue: "",
		ownTurns: [] as string[],
		repetition: 0,
		inhibition: ir(),
		forecast: {},
	};
}
function cr(a, e, t?, l?) {
	let u = a >>> 0,
		f = (c) => c !== l,
		o = {
			curiosity: ue(e.curiosity),
			pace: ue(e.energy),
			play: ue(e.playfulness),
			social: ue(e.social),
			affection: ue(e.affection),
			steadiness: ue(e.discipline),
			autonomy: ue(e.independence),
			loyalty: ue(e.loyalty),
			resonance: 0.74 + G(u, 191) * 0.49,
			handedness: G(u, 192) < 0.5 ? -1 : 1,
		},
		d = o,
		n = rr();
	function r(c) {
		let p = n,
			m = p.affect,
			h = ka(c.dt, 0.016, 10),
			C = (p.turn + 1) % 1e6,
			S = c.signal ?? "still",
			T = ue(c.energy),
			i = ue(c.mood),
			s = ["space", "quiet", "release", "hold", "stroke"].includes(S),
			L = !c.ambient && S !== "still" && S !== "beat",
			x = ["seed", "stone", "light", "rain", "discover"].includes(S),
			I = S === "rhythm" || S === "beat" || S === "shape",
			B = ["hello", "tap", "peer", "double-tap", "play"].includes(S),
			y = S === "swipe" ? ka(c.strength ?? 0.6) : 0,
			b = ka(c.strength ?? (L ? 0.55 : 0.18)),
			v = f("interests") ? (c.memory ?? df) : df,
			O = v[HL(S) ?? c.object ?? "discover"] / 12,
			va =
				p.last === S && f("habituation") ? ka(p.repetition * 0.81 + 0.24) : 0,
			pt = p.forecast[p.last],
			Fe = f("forecast") && pt && pt !== S ? 0.57 : 0,
			Gt = f("refrain") && p.before === S && p.last !== S && p.turn >= 2 && L,
			Ya = f("cadence")
				? ka(p.pulse * Math.exp(-h / 4.8) + (I ? 0.8 : 0))
				: 0,
			Nt = f("revisit") ? p.objectPull * Math.exp(-h / 8) : 0,
			_t = f("exchange") ? p.partner * Math.exp(-h / 6) : 0,
			ma = f("effort") ? p.effort * Math.exp(-h / (5 + 4 * (1 - d.pace))) : 0,
			Pt = f("phase")
				? (t?.intersections[(C * 7) % 60] ?? Math.floor(G(u, C) * 10)) / 9
				: 0.5,
			Lt =
				(p.phase +
					TAU * h * (0.046 + d.pace * 0.028) * d.resonance +
					Pt * 0.37) %
				TAU,
			Jp = S !== p.last,
			No = se(
				m.novelty,
				0.28 + 0.48 * Fe + (Jp ? 0.42 : 0) - 0.25 * va,
				h + 0.18,
				1.4,
			),
			Xt = se(
				m.familiarity,
				0.45 * va + 0.55 * O + 0.15 * d.loyalty,
				h + 0.12,
				3.1,
			),
			ht = se(m.fatigue, 0.86 * (1 - T) + ma * 0.65, h + 0.06, 3.8),
			af = se(
				m.arousal,
				0.12 +
					d.pace * 0.29 +
					0.33 * b +
					y * 0.52 +
					0.22 * Ya -
					0.32 * Number(s) -
					0.18 * ht,
				h + 0.23,
				1.75,
			),
			ef = se(
				m.confidence,
				0.24 + d.autonomy * 0.25 + Xt * 0.38 + i * 0.28 - 0.5 * y,
				h + 0.18,
				3.4,
			),
			tf = se(
				m.valence,
				i * 0.7 + Xt * 0.22 + 0.22 * Number(s) - 0.26 * y + 0.1,
				h + 0.1,
				3,
			),
			_o = se(
				m.curiosity,
				0.54 * d.curiosity + 0.47 * No + 0.23 * T - 0.24 * ht,
				h + 0.12,
				2.3,
			),
			Es = se(
				m.playfulness,
				0.48 * d.play + 0.27 * tf + 0.38 * af - 0.41 * ht,
				h + 0.12,
				2.2,
			),
			Po = se(
				m.receptivity,
				0.46 * d.social +
					0.23 * d.affection +
					0.29 * ef +
					0.17 * Xt -
					0.34 * ma,
				h + 0.1,
				2.8,
			),
			Hs = se(
				m.interest,
				0.42 * _o + 0.25 * Number(x) + 0.3 * No + 0.28 * O,
				h + 0.15,
				1.6,
			),
			Fs = {
				valence: tf,
				arousal: af,
				novelty: No,
				confidence: ef,
				curiosity: _o,
				playfulness: Es,
				fatigue: ht,
				receptivity: Po,
				familiarity: Xt,
				interest: Hs,
			},
			xt = {
				watch:
					0.34 +
					0.28 * (1 - ef) +
					0.13 * d.steadiness +
					y * 0.45 +
					0.11 * Math.cos(Lt),
				investigate:
					0.41 * _o +
					0.44 * Hs +
					0.32 * Nt +
					0.24 * Number(x) +
					0.16 * Fe +
					0.12 * Pt +
					v.discover / 65,
				play:
					0.7 * Es +
					0.16 * T +
					0.13 * Math.sin(Lt) +
					v.play / 56 +
					0.35 * +(S === "play" || S === "double-tap" || c.mode === "dance"),
				echo:
					0.14 +
					0.26 * Po +
					0.68 * Ya +
					0.56 * Number(Gt) +
					0.22 * _t +
					v.rhythm / 65,
				settle:
					0.12 +
					0.54 * ht +
					0.47 * ma +
					0.14 * (1 - tf) +
					0.45 * Number(s) +
					v.quiet / 68,
				share:
					0.11 +
					0.59 * Po +
					0.23 * Xt +
					0.18 * _t +
					0.34 * Number(B) +
					v.hello / 62,
			},
			Gl = ir();
		for (let oa of sr)
			(Gl[oa] = f("inhibition") ? p.inhibition[oa] * Math.exp(-h / 7.5) : 0),
				(xt[oa] -= Gl[oa] * 0.68);
		let Xo =
				s ||
				ue(c.stimulation ?? 0) >= 0.68 ||
				T < 0.4 ||
				i < 0.35 ||
				c.mode === "calm",
			Nl;
		if (!Xo && f("cycle") && S === "still") {
			let oa = p.ownTurns;
			for (let ge = 2; ge <= 6; ge++) {
				let Vs = oa.length - Math.max(12, ge * 3);
				if (Vs < 0) break;
				let Vt = Vs + ge;
				for (; Vt < oa.length && oa[Vt] === oa[Vt - ge]; ) Vt++;
				if (Vt === oa.length) {
					(Nl = oa[Vt - ge]), (xt[Nl] -= 0.25);
					break;
				}
			}
		}
		let sa = Xo
			? "settle"
			: sr.reduce((oa, ge) => (xt[oa] >= xt[ge] ? oa : ge));
		Gl[sa] = ka(Gl[sa] + 0.78);
		let Gs = Math.sin(Lt + Pt * 0.85) * d.handedness < 0 ? -1 : 1,
			lf = f("attention") ? (L ? 0.16 : 0.44) : 0,
			Wp = ka(c.x ?? Gs * (0.26 + 0.53 * Pt), -1, 1),
			$p = ka(c.y ?? 0.56 * Math.cos(Lt * 2), -1, 1),
			Ns = Wp * (1 - lf) + p.x * lf,
			_s = $p * (1 - lf) + p.y * lf,
			aL = ka(0.86 + af * 0.35 + 0.13 * Pt + 0.14 * Ya - 0.28 * ht, 0.7, 1.4),
			eL = {
				seed: u,
				turn: C,
				intent: sa,
				x: Ns,
				y: _s,
				arousal: af,
				confidence: ef,
				valence: tf,
				fatigue: ht,
				familiarity: Xt,
				phase: Lt,
				tempo: aL,
				side: Gs,
			},
			Ps = EL[sa],
			Xs = f("contrast")
				? Ps.filter((oa) => oa !== p.lastCue && oa !== p.penultimateCue)
				: Ps,
			Vo =
				Xs[
					Math.floor(
						ka(0.47 * Pt + 0.26 * (1 + Math.sin(Lt)), 0, 0.999) * Xs.length,
					)
				],
			tL = {
				intent: sa,
				pose: eL,
				affect: Fs,
				scores: xt,
				expression: Vo,
				signal: S,
				familiar: O,
				surprise: Fe,
				refrain: Gt,
				cadence: Ya,
				reason: Xo
					? "quiet or recovery"
					: Nl && Nl !== sa && xt[Nl] + 0.25 > xt[sa]
						? "leaving a repeated pattern"
						: sa === "echo" && Gt
							? "returning pattern"
							: sa === "investigate" && Nt > 0.25
								? "unfinished discovery"
								: sa === "echo" && Ya > 0.25
									? "recent rhythm"
									: "strongest drive",
			},
			lL = {
				ownTurns: [...p.ownTurns.slice(-17), sa],
				affect: Fs,
				x: Ns,
				y: _s,
				turn: C,
				phase: Lt,
				inhibition: Gl,
				repetition: va,
				pulse: sa === "echo" ? Ya * 0.36 : Ya,
				effort: ka(
					ma +
						(sa === "play" || sa === "echo"
							? 0.64
							: sa === "settle"
								? -0.4
								: 0.04),
				),
				objectPull: sa === "investigate" ? 0 : x ? 1 : Nt,
				partner: sa === "share" || sa === "echo" ? 0 : B ? 1 : _t,
				last: S,
				before: p.last,
				forecast: { ...p.forecast, [p.last]: S },
				lastCue: Vo,
				penultimateCue: p.lastCue,
			};
		return {
			...tL,
			commit(oa = Vo) {
				return p !== n ? !1 : ((n = { ...lL, lastCue: oa }), !0);
			},
		};
	}
	return {
		disposition: o,
		propose: r,
		reset() {
			n = rr();
		},
		step(c) {
			let p = r(c);
			return p.commit(), p;
		},
	};
}
const pa = (a, e, t) => Math.max(e, Math.min(t, a)),
	gt = (a, e) => Math.hypot(a.x - e.x, a.y - e.y);
function FL(a, e, t) {
	let l = t ? Math.floor(G(a, 20 + t) * 4294967296) : a,
		u = t
			? {
					...e,
					energy: G(l, 1) * 100,
					curiosity: G(l, 2) * 100,
					playfulness: G(l, 3) * 100,
					social: G(l, 4) * 100,
					independence: G(l, 5) * 100,
				}
			: e,
		f = cr(l, u),
		o = f.step({ dt: 1, energy: 80, mood: 70, signal: "light" });
	return {
		index: t,
		brain: f,
		choice: o,
		x: [0, -0.57, 0.57][t],
		y: [0.42, -0.1, 0.04][t],
		vx: 0,
		vy: 0,
		gazeX: 0,
		gazeY: 0,
		wake: 0,
		phase: TAU * G(l, 7),
		pace: 2 + 0.7 * G(l, 9),
		sociability: 0.35 + u.social * 0.006,
		flavour: G(l, 11),
		target: { x: 0, y: 0 },
		response: !1,
		lastPeer: -1e3,
	};
}
function ad(a, e) {
	let t = [0, 1, 2].map((u) => FL(a, e, u));
	return {
		seed: a,
		school: t,
		objects: [{ x: 0.12, y: -0.03, born: 0, kind: "seed", visitors: 0 }],
		frame: 0,
		rain: !1,
		blooms: 0,
		echoes: 0,
		meetings: 0,
		bloom: { x: 0, y: 0, born: -1e3 },
		ripple: { x: 0, y: 0, born: -1e3 },
	};
}
function ed(a, e, t, l) {
	if (e === "rain") {
		a.rain = !a.rain;
		return;
	}
	let u = { x: pa(t, -0.92, 0.92), y: pa(l, -0.92, 0.92) };
	(a.ripple = { ...u, born: a.frame }),
		a.objects.length === 6 && a.objects.shift(),
		a.objects.push({ ...u, born: a.frame, kind: e, visitors: 0 });
}
function GL(a, e, t, l) {
	let u = a.school[(e.index + 1) % 3];
	for (let S of a.school) S !== e && gt(e, S) < gt(e, u) && (u = S);
	let f = gt(e, u) < 0.78,
		o = a.objects.reduce(
			(S, T) => {
				let i = (s) =>
					gt(e, s) +
					(a.frame - s.born) / 700 +
					(s.visitors & (1 << e.index) ? 0.9 : 0);
				return !S || i(T) < i(S) ? T : S;
			},
			void 0,
		),
		d = l && f && a.frame - u.lastPeer < 29 && !u.response,
		n = o ?? u,
		r = d ? "rhythm" : (o?.kind ?? (a.rain ? "rain" : f ? "peer" : "still"));
	e.choice = e.brain.step({
		dt: 1,
		energy: 63 + 20 * Math.sin(t * 0.12 + e.index),
		mood: a.rain ? 56 : 78,
		signal: r,
		x: pa(n.x - e.x, -1, 1),
		y: pa(n.y - e.y, -1, 1),
		strength: f ? 0.7 : 0.45,
	});
	let { intent: c, pose: p } = e.choice,
		m = e.phase + (p.side * e.index * TAU) / 3,
		h = 0.72 * Math.sin(0.48 * t + e.flavour * TAU + e.index),
		C = 0.18 + 0.4 * Math.sin(0.31 * t + p.phase + e.index);
	if (o?.kind === "stone") {
		let S = Math.atan2(e.y - o.y, e.x - o.x),
			T = a.rain && c === "settle" ? 0.24 : 0.63;
		e.target = { x: o.x + T * Math.cos(S), y: o.y + T * Math.sin(S) };
	} else if (c === "settle") e.target = { x: e.x * 0.85, y: 0.58 };
	else if (o && !(o.visitors & (1 << e.index))) {
		let S = c === "watch" ? 0.23 : 0.09;
		e.target = { x: o.x + S * Math.sin(m), y: o.y + S * Math.cos(m) };
	} else
		c === "share" || c === "echo" || d
			? (e.target = {
					x: u.x + Math.cos(m) * 0.38,
					y: u.y + Math.sin(m) * 0.38,
				})
			: (e.target = { x: h, y: C });
	(e.target.x = pa(e.target.x, -0.78, 0.78)),
		(e.target.y = pa(e.target.y, -0.28, 0.66));
}
function td(a, e = !0) {
	a.frame++;
	let t = a.frame / 30;
	if (a.frame % 285 === 0 && !a.objects.some((l) => a.frame - l.born < 210)) {
		let l = a.frame / 285;
		ed(
			a,
			l % 3 ? "seed" : "light",
			G(a.seed, l + 400) * 1.25 - 0.625,
			0.08 + 0.35 * G(a.seed, l + 800),
		);
	}
	for (let l = a.objects.length - 1; l >= 0; --l) {
		let u = a.objects[l];
		if (a.frame - u.born > (u.kind === "seed" ? 340 : 530)) {
			a.objects.splice(l, 1);
			continue;
		}
		let f = u.kind === "stone" ? 0.74 : u.kind === "seed" ? 0.28 : -0.08;
		if (
			((u.y += (f - u.y) * (u.kind === "stone" ? 0.06 : 0.016)),
			u.kind === "light" &&
				(u.x = pa(u.x + 0.004 * Math.cos(t + l), -0.85, 0.85)),
			u.kind !== "stone")
		) {
			for (let o of a.school)
				gt(o, u) < 0.235 &&
					!(u.visitors & (1 << o.index)) &&
					((u.visitors |= 1 << o.index), (o.wake = 1), a.meetings++);
			u.kind === "seed" &&
				u.visitors === 7 &&
				(a.blooms++,
				(a.bloom = { x: u.x, y: u.y, born: a.frame }),
				(u.kind = "light"),
				(u.born = a.frame));
		}
	}
	for (let l of a.school)
		(a.frame === 1 || a.frame % 30 === l.index * 10) && GL(a, l, t, e);
	for (let l of a.school) {
		let { pose: u, intent: f } = l.choice,
			o = l.target.x - l.x,
			d = l.target.y - l.y,
			n = 0;
		(l.gazeX += 0.13 * (pa(o * 5, -1, 1) - l.gazeX)),
			(l.gazeY += 0.13 * (pa(d * 5, -1, 1) - l.gazeY));
		for (let p of a.school) {
			if (l === p) continue;
			let m = Math.max(0.001, gt(l, p)),
				h = (Math.max(0, 0.43 - m) * 2.7) / m;
			(o += (l.x - p.x) * h),
				(d += (l.y - p.y) * h),
				e &&
					m < 0.92 &&
					((n += (1 - m / 0.92) * Math.sin(p.phase - l.phase)),
					!p.response &&
						a.frame - p.lastPeer === 8 + l.index * 2 &&
						a.frame - l.lastPeer > 32 &&
						((l.wake = 1),
						(l.lastPeer = a.frame),
						(l.response = !0),
						a.echoes++));
		}
		(l.phase += (l.pace * u.tempo + 0.29 * l.sociability * n) / 30),
			l.phase >= TAU &&
				((l.phase -= TAU),
				a.frame - l.lastPeer > 38 &&
					((l.wake = 0.7), (l.lastPeer = a.frame), (l.response = !1)));
		let r = f === "settle" ? 0.18 : 0.61 + u.arousal * 0.65,
			c = f === "play" ? 0.18 : 0.036;
		(l.vx += ((o + c * Math.cos(l.phase)) * r - l.vx) * 0.104),
			(l.vy += ((d + c * Math.sin(l.phase)) * r - l.vy) * 0.104),
			(l.x = pa(l.x + pa(l.vx, -0.58, 0.58) / 30, -0.8, 0.8)),
			(l.y = pa(l.y + pa(l.vy, -0.58, 0.58) / 30, -0.29, 0.68)),
			(l.wake *= 0.91);
	}
	for (let l = 0; l < 3; ++l)
		for (let u of a.school)
			for (let f of a.school) {
				if (f.index <= u.index) continue;
				let o = gt(u, f);
				if (o >= 0.295) continue;
				let d = o ? (u.x - f.x) / o : 1,
					n = o ? (u.y - f.y) / o : 0,
					r = (0.295 - o) * 0.5;
				(u.x = pa(u.x + d * r, -0.8, 0.8)),
					(f.x = pa(f.x - d * r, -0.8, 0.8)),
					(u.y = pa(u.y + n * r, -0.29, 0.68)),
					(f.y = pa(f.y - n * r, -0.29, 0.68));
			}
}

export const GROUP_COUNT = 64;
export const TICKS_PER_SECOND = 30;

/** Seed for group number 1-64. */
export function groupSeed(group: number): number {
	return Math.floor(4294967296 * G(group, 44));
}

export interface GroupPersonality {
	curiosity: number;
	energy: number;
	playfulness: number;
	affection: number;
	loyalty: number;
	independence: number;
	discipline: number;
	social: number;
	quirks: string[];
	temperament: string;
}

/** Starting traits (0-100) for a group number. */
export function groupPersonality(group: number): GroupPersonality {
	const seed = groupSeed(group);
	const o = (n: number) => Math.round(100 * G(seed, n));
	return {
		curiosity: o(1),
		energy: o(2),
		playfulness: o(3),
		affection: o(4),
		loyalty: o(5),
		independence: o(6),
		discipline: o(7),
		social: o(8),
		quirks: [],
		temperament: "",
	};
}

export function createGroupWorld(group: number) {
	return ad(groupSeed(group), groupPersonality(group));
}

export type DreamWorld = ReturnType<typeof ad>;
export type PlaceKind = "seed" | "light" | "stone" | "rain";

export { ad as createWorld, ed as placeItem, td as tickWorld };

/** Reset in place so the canvas keeps drawing the same world object. */
export function resetWorld(world: DreamWorld, group: number) {
	Object.assign(world, createGroupWorld(group));
}
