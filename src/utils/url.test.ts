import { describe, expect, it } from 'vitest';
import { withBase } from './url';

describe('withBase', () => {
	it('prefixes a path with a repo base', () => {
		expect(withBase('/reviews/dune/', '/Captains-Log')).toBe('/Captains-Log/reviews/dune/');
	});

	it('handles a base with a trailing slash', () => {
		expect(withBase('/blog', '/Captains-Log/')).toBe('/Captains-Log/blog');
	});

	it('maps the homepage to the base root', () => {
		expect(withBase('/', '/Captains-Log')).toBe('/Captains-Log/');
	});

	it('adds a leading slash when the path has none', () => {
		expect(withBase('favicon.svg', '/Captains-Log')).toBe('/Captains-Log/favicon.svg');
	});

	it('leaves paths unchanged when the site is served from the root', () => {
		expect(withBase('/#shelves', '/')).toBe('/#shelves');
	});
});
