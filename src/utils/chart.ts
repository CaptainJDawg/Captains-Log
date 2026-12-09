// Drawing helpers for the voyage chart on the homepage: island coastlines and the route between them.
// Everything is computed from numbers, so the same island is drawn the same way on every build.

export type Point = { x: number; y: number };

/** A small seeded random number generator (mulberry32): the same seed always gives the same numbers. */
export function seededRandom(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const round = (n: number) => Math.round(n * 10) / 10;

/**
 * Turns points into a smooth SVG path that passes through every one of them (a Catmull-Rom spline,
 * written as cubic Bézier curves because that is what SVG draws). `closed` joins the end back to the start.
 */
export function smoothPath(points: Point[], closed = false): string {
	if (points.length < 2) throw new RangeError('A path needs at least two points');
	const at = (i: number) => (closed ? points[(i + points.length) % points.length] : points[Math.max(0, Math.min(points.length - 1, i))]);
	const segments = closed ? points.length : points.length - 1;
	let d = `M${round(points[0].x)} ${round(points[0].y)}`;
	for (let i = 0; i < segments; i++) {
		const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
		// Each curve leaves p1 heading the way from p0 to p2, and reaches p2 heading the way from p1 to p3.
		const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
		const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
		d += ` C${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(p2.x)} ${round(p2.y)}`;
	}
	return closed ? `${d} Z` : d;
}

/**
 * An island coastline centred on (0, 0), about `radius` across in each direction.
 * The radius wobbles as it goes round: a few slow swells give the island its shape (headlands and bays),
 * and faster ripples make the coast look hand-drawn. `stretch` makes it wider than it is tall.
 */
export function islandPath(seed: number, radius = 40, stretch = 1.3): string {
	const random = seededRandom(seed);
	const waves = [
		{ frequency: 2, size: 0.18 + random() * 0.1 },
		{ frequency: 3, size: 0.1 + random() * 0.08 },
		{ frequency: 5, size: 0.04 + random() * 0.04 },
		{ frequency: 9, size: 0.02 + random() * 0.02 },
	].map((wave) => ({ ...wave, phase: random() * Math.PI * 2 }));
	const steps = 40;
	const points = Array.from({ length: steps }, (_, i) => {
		const angle = (i / steps) * Math.PI * 2;
		const wobble = waves.reduce((sum, { frequency, size, phase }) => sum + size * Math.sin(frequency * angle + phase), 1);
		return { x: Math.cos(angle) * radius * wobble * stretch, y: Math.sin(angle) * radius * wobble };
	});
	return smoothPath(points, true);
}
