import { describe, expect, it } from 'vitest';
import {
	arrangeShelves,
	authorOptions,
	filterBooks,
	filtersFromParams,
	isFiltered,
	isGroupBy,
	NO_FILTERS,
	isSortBy,
	monthLabel,
	ratingLabel,
	type ShelfBook,
	slugify,
	sortBooks,
	tagOptions,
	normaliseTags,
	SUGGESTED_TAGS,
	titleSortKey,
	toDateKey,
	writeFilterParams,
} from './shelving';

const book = (overrides: Partial<ShelfBook> & Pick<ShelfBook, 'id'>): ShelfBook => ({
	title: overrides.id,
	author: 'Author',
	genre: 'Fiction',
	rating: 4,
	readScore: 'Must Read',
	reviewDate: '2026-01-01',
	tags: ['LitRPG', 'Comedy'],
	...overrides,
});

const books: ShelfBook[] = [
	book({ id: 'dcc', title: 'Dungeon Crawler Carl', author: 'Matt Dinniman', rating: 4, reviewDate: '2026-08-12' }),
	book({ id: 'gate', title: 'The Gate of the Feral Gods', author: 'Matt Dinniman', rating: 3, readScore: 'Worth Reading', reviewDate: '2026-08-30' }),
	book({ id: 'parade', title: 'A Parade of Horribles', author: 'Matt Dinniman', rating: 5, reviewDate: '2026-10-11' }),
	book({ id: 'broke', title: 'How Countries Go Broke', author: 'Ray Dalio', genre: 'Non-Fiction', rating: 4, reviewDate: '2026-08-18', tags: ['Economics', 'Finance'] }),
	book({ id: 'nations', title: 'Why Nations Fail', author: 'Acemoglu & Robinson', genre: 'Non-Fiction', rating: 5, reviewDate: '2024-01-15', tags: ['Economics', 'History', 'Politics'] }),
];

const summary = (groupBy: Parameters<typeof arrangeShelves>[1], sortBy: Parameters<typeof arrangeShelves>[2] = 'oldest') =>
	arrangeShelves(books, groupBy, sortBy).map((shelf) => [shelf.label, shelf.bookIds]);

describe('arrangeShelves', () => {
	it('shelves by genre in a fixed order, keeping empty genre shelves', () => {
		expect(summary('genre')).toEqual([
			['Fiction', ['dcc', 'gate', 'parade']],
			['Non-Fiction', ['nations', 'broke']],
			['Fantasy', []],
		]);
	});

	it('shelves by read score, best first, without empty shelves', () => {
		expect(summary('readScore')).toEqual([
			['Must Read', ['nations', 'dcc', 'broke', 'parade']],
			['Worth Reading', ['gate']],
		]);
	});

	it('shelves by review month, newest month first', () => {
		expect(summary('month')).toEqual([
			['October 2026', ['parade']],
			['August 2026', ['dcc', 'broke', 'gate']],
			['January 2024', ['nations']],
		]);
	});

	it('shelves by author A-Z', () => {
		expect(summary('author').map(([label]) => label)).toEqual(['Acemoglu & Robinson', 'Matt Dinniman', 'Ray Dalio']);
	});

	it('shelves by star rating, highest first', () => {
		expect(summary('rating')).toEqual([
			['5 stars', ['nations', 'parade']],
			['4 stars', ['dcc', 'broke']],
			['3 stars', ['gate']],
		]);
	});

	it('applies the chosen sort within each shelf', () => {
		expect(summary('genre', 'newest')[0]).toEqual(['Fiction', ['parade', 'gate', 'dcc']]);
		expect(summary('genre', 'title')[0]).toEqual(['Fiction', ['dcc', 'gate', 'parade']]);
	});

	it('does not change the input array', () => {
		const ids = books.map((b) => b.id);
		arrangeShelves(books, 'rating', 'title');
		expect(books.map((b) => b.id)).toEqual(ids);
	});
});

describe('sortBooks', () => {
	it('sorts by rating, breaking ties by title', () => {
		expect(sortBooks(books, 'rating').map((b) => b.id)).toEqual(['parade', 'nations', 'dcc', 'broke', 'gate']);
	});

	it('sorts by title ignoring a leading "The"/"A"', () => {
		expect(sortBooks(books, 'title').map((b) => b.id)).toEqual(['dcc', 'gate', 'broke', 'parade', 'nations']);
	});

	it('breaks date ties by title', () => {
		const sameDay = [book({ id: 'b', title: 'Beta' }), book({ id: 'a', title: 'Alpha' })];
		expect(sortBooks(sameDay, 'newest').map((b) => b.id)).toEqual(['a', 'b']);
	});
});

describe('labels and keys', () => {
	it('formats month and rating labels', () => {
		expect(monthLabel('2026-09-09')).toBe('September 2026');
		expect(ratingLabel(1)).toBe('1 star');
		expect(ratingLabel(4.5)).toBe('4.5 stars');
	});

	it('builds title keys and date keys', () => {
		expect(titleSortKey('The Gate of the Feral Gods')).toBe('gate of the feral gods');
		expect(titleSortKey('An Echo')).toBe('echo');
		expect(titleSortKey('Theory of Everything')).toBe('theory of everything');
		expect(toDateKey(new Date(2026, 8, 9))).toBe('2026-09-09');
	});

	it('validates option values from the URL', () => {
		expect(isGroupBy('author')).toBe(true);
		expect(isGroupBy('colour')).toBe(false);
		expect(isSortBy('title')).toBe(true);
		expect(isSortBy(null)).toBe(false);
	});
});

describe('filtering', () => {
	const ids = (list: ShelfBook[]) => list.map((b) => b.id).sort();

	it('shows everything with no filters', () => {
		expect(filterBooks(books, NO_FILTERS)).toHaveLength(books.length);
		expect(isFiltered(NO_FILTERS)).toBe(false);
	});

	it('shows books with any of the chosen tags', () => {
		expect(ids(filterBooks(books, { ...NO_FILTERS, tags: ['history'] }))).toEqual(['nations']);
		expect(ids(filterBooks(books, { ...NO_FILTERS, tags: ['history', 'finance'] }))).toEqual(['broke', 'nations']);
	});

	it('requires every kind of filter to match', () => {
		expect(ids(filterBooks(books, { ...NO_FILTERS, tags: ['economics'], author: 'ray-dalio' }))).toEqual(['broke']);
		expect(filterBooks(books, { ...NO_FILTERS, tags: ['comedy'], genres: ['non-fiction'] })).toEqual([]);
	});

	it('with "all", shows only books that have every chosen tag', () => {
		const all = { ...NO_FILTERS, tagMatch: 'all' as const };
		expect(ids(filterBooks(books, { ...all, tags: ['economics', 'history'] }))).toEqual(['nations']);
		expect(ids(filterBooks(books, { ...all, tags: ['economics'] }))).toEqual(['broke', 'nations']);
		expect(filterBooks(books, { ...all, tags: ['comedy', 'economics'] })).toEqual([]);
	});

	it('does not count the any/all switch on its own as a filter', () => {
		expect(isFiltered({ ...NO_FILTERS, tagMatch: 'all' })).toBe(false);
	});

	it('filters by genre', () => {
		expect(ids(filterBooks(books, { ...NO_FILTERS, genres: ['non-fiction'] }))).toEqual(['broke', 'nations']);
	});

	it('hides empty genre shelves while filtering', () => {
		const shown = filterBooks(books, { ...NO_FILTERS, genres: ['fiction'] });
		expect(arrangeShelves(shown, 'genre', 'oldest', false).map((shelf) => shelf.label)).toEqual(['Fiction']);
	});
});

describe('filter options', () => {
	it('lists every suggested tag, used tags first', () => {
		const options = tagOptions(books);
		expect(options).toHaveLength(SUGGESTED_TAGS.length);
		expect(options.slice(0, 6).map((o) => [o.label, o.count])).toEqual([
			['Comedy', 3],
			['Economics', 2],
			['Finance', 1],
			['History', 1],
			['LitRPG', 3],
			['Politics', 1],
		]);
		expect(options.at(-1)?.count).toBe(0);
	});

	it('adds a chip for tags that are not suggested, merging different capitals', () => {
		const withNew = [...books, book({ id: 'tress', tags: ['Pirates', 'Comedy'] }), book({ id: 'pirate2', tags: ['pirates'] })];
		const options = tagOptions(withNew);
		expect(options).toHaveLength(SUGGESTED_TAGS.length + 1);
		expect(options.find((o) => o.value === 'pirates')).toEqual({ value: 'pirates', label: 'Pirates', count: 2 });
		expect(filterBooks(withNew, { ...NO_FILTERS, tags: ['pirates'] }).map((b) => b.id)).toEqual(['tress', 'pirate2']);
	});

	it('tidies typed tags, reusing known spellings', () => {
		expect(normaliseTags([' pirates ', 'High fantasy', 'PIRATES', '', 'Swashbuckling'], ['Pirates', 'High Fantasy'])).toEqual([
			'Pirates',
			'High Fantasy',
			'Swashbuckling',
		]);
	});

	it('lists authors A-Z with slugs', () => {
		expect(authorOptions(books).map((o) => o.value)).toEqual(['acemoglu-robinson', 'matt-dinniman', 'ray-dalio']);
	});

	it('makes address-friendly slugs', () => {
		expect(slugify('Science Fiction')).toBe('science-fiction');
		expect(slugify('Acemoglu & Robinson')).toBe('acemoglu-robinson');
		expect(slugify("Carl's Doomsday Scenario")).toBe('carls-doomsday-scenario');
	});

	it('reads and writes filters in the address, ignoring junk', () => {
		const params = new URLSearchParams('tags=comedy,nonsense&genres=fiction&author=nobody&sort=newest');
		expect(filtersFromParams(params, books)).toEqual({ tags: ['comedy'], tagMatch: 'any', genres: ['fiction'], author: '' });
		expect(filtersFromParams(new URLSearchParams('tags=comedy&match=all'), books).tagMatch).toBe('all');
		expect(filtersFromParams(new URLSearchParams('match=both'), books).tagMatch).toBe('any');

		writeFilterParams(params, { tags: ['comedy'], tagMatch: 'all', genres: [], author: '' });
		expect(params.get('match')).toBe('all');
		writeFilterParams(params, { tags: [], tagMatch: 'any', genres: ['fiction'], author: 'ray-dalio' });
		expect(params.has('match')).toBe(false);
		expect(params.has('tags')).toBe(false);
		expect(params.get('author')).toBe('ray-dalio');
		expect(params.get('sort')).toBe('newest');
	});
});
