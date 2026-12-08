import { describe, expect, it } from 'vitest';
import { roman } from './roman';

describe('roman', () => {
	it('writes the portfolio section numbers', () => {
		expect([1, 2, 3, 4, 5, 6, 7].map(roman)).toEqual(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']);
	});
	it('uses subtraction for 4s and 9s', () => {
		expect(roman(9)).toBe('IX');
		expect(roman(14)).toBe('XIV');
		expect(roman(1994)).toBe('MCMXCIV');
	});
	it('refuses numbers with no Roman numeral', () => {
		expect(() => roman(0)).toThrow(RangeError);
		expect(() => roman(2.5)).toThrow(RangeError);
	});
});
