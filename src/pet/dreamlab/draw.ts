/* eslint-disable prefer-const, @typescript-eslint/no-unused-expressions -- line-for-line port of the compiled Dream laboratory build. */
// Dream laboratory canvas drawing, ported from the compiled offline build.
import type { DreamWorld } from "./simulation";
// Same sampler as the simulation (Moss60 sampleMath).
import { sampleMath as G } from "@/lib/moss60/living/core";

const TAU = 2 * Math.PI;
type Ctx = CanvasRenderingContext2D;

function Ca(a: Ctx, e: number, t: number, l: number, u: number, f: string | CanvasGradient, o = 0) {
	(a.fillStyle = f), a.beginPath(), a.ellipse(e, t, l, u, o, 0, TAU), a.fill();
}
function Go(a: Ctx, e: number, t: number, l: number, u: string) {
	let f = a.createRadialGradient(e, t, 0, e, t, l);
	f.addColorStop(0, u),
		f.addColorStop(1, u.slice(0, 7) + "00"),
		(a.fillStyle = f),
		a.fillRect(e - l, t - l, l * 2, l * 2);
}
function Ft(a: Ctx, e: number, t: number, l: number, u: number, f: string | CanvasGradient, o = 0) {
	a.beginPath(),
		a.ellipse(e, t, l, u, o, 0, TAU),
		(a.strokeStyle = f),
		a.stroke();
}
function Sg(a: Ctx, e: number, t: number, l: number) {
	let u = t * 0.31,
		f = Math.min(e, t) * 0.084,
		o = a.createLinearGradient(0, 0, 0, t);
	for (let [d, n] of [
		[0, "#0d1039"],
		[0.19, "#555196"],
		[0.28, "#e8959b"],
		[0.31, "#ffca8c"],
		[0.32, "#477ca3"],
		[0.5, "#143861"],
		[0.76, "#092541"],
		[1, "#04152c"],
	] as [number, string][])
		o.addColorStop(d, n);
	(a.fillStyle = o),
		a.fillRect(0, 0, e, t),
		Go(a, e * 0.5, u * 0.72, f * 4, "#ffb365aa");
	for (let d = 0; d < 95; d++)
		Ca(a, e * G(l, d), u * G(l, 120 + d), 0.55, 0.85, "#fff7d2ad");
	for (let d = 1; d <= 4; d++)
		Ft(
			a,
			e / 2,
			u * 0.59,
			f * (1.32 + 0.46 * d),
			f * (1.32 + 0.46 * d),
			"#ffd69743",
		);
	Ca(a, e / 2, u * 0.59, f, f, "#fff3c2");
	for (let d = 0; d < 3; d++) {
		a.beginPath(), a.moveTo(0, u);
		for (let n = 0; n <= 96; n++) {
			let r = n / 96,
				c = (Math.cos(r * TAU + d * 0.45) * 0.27 + 0.49) * (1 - 0.23 * d);
			a.lineTo(
				r * e,
				u *
					(1 -
						c *
							(0.74 + 0.18 * Math.cos(18 * r + d) + 0.2 * G(l, n + d * 81))),
			);
		}
		a.lineTo(e, u),
			(a.fillStyle = ["#7e5785", "#423e71", "#182e52"][d]),
			a.fill();
	}
	for (let d = 0; d < 120; d++) {
		let n = G(l, d + 326);
		Ca(a, e * G(l, d + 562), u + (t - u) * n, 1 + n * 14, 0.6, "#9be6ff2b");
	}
	for (let d of [0, 1]) {
		a.save(), a.translate(e * d, t), d && a.scale(-1, 1);
		for (let n = 0; n < 30; n++) {
			let r = n + d * 70,
				c = e * G(l, r) * 0.45,
				p =
					(0.06 + 0.44 * Math.max(0, 0.58 - c / e)) *
					t *
					(0.35 + G(l, r + 68)),
				m = ["#114463", "#116170", "#041126", "#082139"][n % 4];
			a.beginPath(),
				a.moveTo(c, 0),
				a.bezierCurveTo(
					c + p * 0.12,
					-p * 0.45,
					c - 12,
					-p * 0.4,
					c + 16,
					-p,
				),
				a.bezierCurveTo(c + 5, -p * 0.48, c + 21, -p * 0.48, c + 9, 0),
				(a.fillStyle = m),
				a.fill(),
				n % 4 === 1 &&
					(Go(a, c + 16, -p, 12, "#61ffc059"),
					Ca(a, c + 16, -p, 1.75, 3.5, "#89ffd2", 0.45));
		}
		a.restore();
	}
}
const CREATURE_COLOURS = [
	["#77ffde", "#157980", "#7dd7ff"],
	["#ffc18d", "#ae405b", "#ff999b"],
	["#d7baff", "#6640bb", "#ba9bff"],
];
function Cg(a: Ctx, e, t: number, l: number) {
	let u = ((e.x + 1) * t) / 2,
		f = ((e.y + 1) * l) / 2,
		[o, d, n] = CREATURE_COLOURS[e.index],
		r = Math.min(t * 0.065, l * 0.08) * (e.index ? 0.81 : 1),
		c = Math.sin(e.phase),
		p =
			e.choice.intent === "settle"
				? 0.14
				: Math.max(0.14, Math.min(1, 8 * (1 + Math.cos(e.phase))));
	a.save(),
		a.translate(u, f),
		a.scale(r, r),
		(a.lineWidth = 0.038),
		Ca(a, 0, 1.25, 1.15, 0.19, "#0410246e"),
		Go(a, 0, 0, 2.35 + e.wake, o + "50"),
		e.wake > 0.03 &&
			((a.globalAlpha = e.wake),
			Ft(a, 0, 0, 2.7 - e.wake, 1.75 - e.wake, o),
			(a.globalAlpha = 1)),
		a.translate(0, c * 0.068 - e.wake * 0.15),
		a.rotate(Math.atan(e.vx) * 0.49);
	for (let h of [-1, 1]) {
		a.save(),
			a.scale(h, 1),
			a.beginPath(),
			a.moveTo(0.15, 0.39),
			a.bezierCurveTo(0.35, 1.18, 0.89 + 0.17 * c, 1, 0.64 + 0.48 * c, 1.81),
			a.bezierCurveTo(0.59 + 0.17 * c, 1.1, 0.15, 1.54, 0, 0.52),
			(a.fillStyle = d),
			a.fill(),
			(a.strokeStyle = n),
			a.stroke();
		for (let C = 0; C <= e.index + 1; C++)
			a.save(),
				a.translate(0.68, -0.14),
				a.rotate(C * 0.51 - 0.76 + c * 0.21),
				a.beginPath(),
				a.moveTo(-0.21, -0.23),
				a.quadraticCurveTo(0.34, -0.45, 1.09 - C * 0.14, -0.22),
				a.quadraticCurveTo(0.4, 0.24, -0.2, 0.21),
				(a.fillStyle = d),
				a.fill(),
				(a.strokeStyle = n),
				a.stroke(),
				Ca(a, 0.67 - C * 0.12, -0.18, 0.14, 0.05, o, -0.16),
				a.restore();
		a.restore();
	}
	let m = a.createRadialGradient(-0.3, -0.53, 0.1, 0, 0, 1.06);
	m.addColorStop(0, "#efFFFF"),
		m.addColorStop(0.5, o),
		m.addColorStop(1, d),
		Ca(a, 0, 0, 1, 0.88 - 0.05 * c, m),
		Ft(a, 0, 0, 1, 0.88 - 0.05 * c, o),
		Ca(a, 0.12 * e.gazeX, 0.04, 0.8, 0.61, "#0a1433");
	for (let h of [-1, 1]) {
		let C = 0.36 * h + e.gazeX * 0.2,
			S = 0.05 + e.gazeY * 0.13;
		Ca(a, C, S, 0.117, 0.19 * p, o),
			Ca(a, C - 0.04, S - 0.07 * p, 0.048, 0.06 * p, "white"),
			Ca(a, C, S + 0.29, 0.12, 0.04, n + "99");
	}
	a.save(),
		a.translate(0, -0.65),
		a.rotate(Math.PI / 4),
		(a.fillStyle = "#fff4b7"),
		a.fillRect(-0.12, -0.12, 0.24, 0.24),
		a.restore(),
		Ft(a, 0, -1.12 - e.wake * 0.11, 0.66, 0.115, "#ffde96", c * 0.085),
		a.restore();
}
function yg(a: Ctx, e: CanvasImageSource, t: DreamWorld, l: number, u: number) {
	a.drawImage(e, 0, 0, l, u);
	let f = t.frame / 30;
	a.lineWidth = 0.85;
	for (let o = 0; o < 42; o++) {
		let d = o / 42,
			n = 0.5 + (0.025 + 0.15 * d) * Math.cos(o * 17 + f * 0.45);
		Ca(
			a,
			l * n,
			u * (0.319 + d * 0.23),
			1 + 13 * (0.5 + 0.48 * Math.sin(o * 10 + f)),
			0.72,
			"#ffcc9852",
		);
	}
	if (t.rain) {
		(a.fillStyle = "#2633595c"), a.fillRect(0, 0, l, u), a.beginPath();
		for (let o = 0; o < 72; o++) {
			let d = l * G(t.seed, o),
				n = u * ((f * 0.84 + G(t.seed, o + 85)) % 1);
			a.moveTo(d, n), a.lineTo(d - 3, n + 12);
		}
		(a.strokeStyle = "#aef9ff8c"), a.stroke();
	}
	for (let { x: o, y: d, kind: n, visitors: r } of t.objects) {
		if (
			(a.save(),
			a.translate(((o + 1) * l) / 2, ((d + 1) * u) / 2),
			n === "stone")
		)
			Ca(a, 0, 5, 14, 5, "#041122bc"),
				Ca(a, 0, 0, 12, 7.5, "#6e7394", -0.21),
				Ca(a, -2, -3, 7, 2, "#dfd5ef", -0.21);
		else {
			let c = n === "seed" ? "#9affa1" : "#ffdf83";
			if ((Go(a, 0, 0, 40, c + "80"), a.rotate(f * 0.6), n === "seed"))
				for (let p = 0; p < 3; ++p)
					a.rotate(TAU / 3),
						Ca(
							a,
							0,
							-7,
							3.2,
							6.1,
							r & (1 << p) ? CREATURE_COLOURS[p][0] : "#87bfa369",
							0.22,
						),
						Ft(a, 0, -7, 3.2, 6.1, "#daffcb", 0.22);
			else for (let p = 0; p < 3; ++p) Ft(a, 0, 0, 14, 6, c, (p * TAU) / 3);
			Ca(a, 0, 0, 4, 4, "#fffed5");
		}
		a.restore();
	}
	for (let o of t.school) Cg(a, o, l, u);
	for (let o of [t.ripple, t.bloom]) {
		let d = (t.frame - o.born) / (o === t.bloom ? 98 : 32);
		if (!(d > 1)) {
			a.globalAlpha = 1 - d;
			for (let n = 0; n < (o === t.bloom ? 7 : 1); n++)
				Ft(
					a,
					((o.x + 1) * l) / 2,
					((o.y + 1) * u) / 2,
					9 + d * 90,
					6 + d * 40,
					"#fff3b4",
					(n * TAU) / 7,
				);
			a.globalAlpha = 1;
		}
	}
}

export { Sg as drawBackground, yg as drawScene };
