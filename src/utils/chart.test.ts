import { describe, expect, it } from 'vitest';
import { smoothPath } from './chart';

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
