// Drawing helper for the voyage chart on the homepage: the route between the destinations.

export type Point = { x: number; y: number };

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
