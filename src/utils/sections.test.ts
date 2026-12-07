import { describe, expect, it } from 'vitest';
import { inSequence, neighbours, sectionHref } from './sections';

describe('neighbours', () => {
	it('links the middle of the sequence both ways', () => {
		expect(neighbours('beyond-the-classroom')).toEqual({
			previous: 'professional-industry',
			next: 'development',
		});
	});

	it('has no previous for the first or next for the last', () => {
		expect(neighbours('learned-from-others').previous).toBeUndefined();
		expect(neighbours('next').next).toBeUndefined();
	});

	it('returns nothing for a section outside the sequence', () => {
		expect(neighbours('learn-more')).toEqual({});
	});
});

describe('sectionHref', () => {
	it('maps About me to the homepage', () => {
		expect(sectionHref('about-me')).toBe('/');
		expect(sectionHref('next')).toBe('/next');
	});

	it('throws for an unknown section', () => {
		expect(() => sectionHref('nope')).toThrow(/No route for section 'nope'/);
	});
});

describe('inSequence', () => {
	it('is true only for sections 3-7', () => {
		expect(inSequence('development')).toBe(true);
		expect(inSequence('learn-more')).toBe(false);
	});
});
