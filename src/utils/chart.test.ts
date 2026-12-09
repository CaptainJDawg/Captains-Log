import { describe, expect, it } from 'vitest';
import { islandPath, seededRandom, smoothPath } from './chart';

describe('seededRandom', () => {
	it('gives the same numbers for the same seed', () => {
		const a = seededRandom(7);
		const b = seededRandom(7);
		expect([a(), a(), a()]).toEqual([b(), b(), b()]);
	});

	it('stays between 0 and 1', () => {
		const random = seededRandom(1);
		for (let i = 0; i < 1000; i++) {
			const n = random();
			expect(n).toBeGreaterThanOrEqual(0);
			expect(n).toBeLessThan(1);
		}
	});
});

describe('smoothPath', () => {
	it('starts at the first point and ends at the last', () => {
		const d = smoothPath([
			{ x: 0, y: 0 },
			{ x: 10, y: 5 },
			{ x: 20, y: 0 },
		]);
		expect(d.startsWith('M0 0')).toBe(true);
		expect(d.endsWith('20 0')).toBe(true);
		expect(d.match(/C/g)).toHaveLength(2);
	});

	it('closes a closed path, with one curve per point', () => {
		const d = smoothPath(
			[
				{ x: 0, y: 0 },
				{ x: 10, y: 0 },
				{ x: 5, y: 8 },
			],
			true,
		);
		expect(d.endsWith('Z')).toBe(true);
		expect(d.match(/C/g)).toHaveLength(3);
	});

	it('refuses a single point', () => {
		expect(() => smoothPath([{ x: 0, y: 0 }])).toThrow(RangeError);
	});
});

describe('islandPath', () => {
	it('draws the same island for the same seed, and a different one for another', () => {
		expect(islandPath(3)).toBe(islandPath(3));
		expect(islandPath(3)).not.toBe(islandPath(4));
	});

	it('is a closed shape', () => {
		expect(islandPath(5)).toMatch(/^M.* Z$/);
	});
});
