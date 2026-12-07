import { describe, expect, it } from 'vitest';
import {
	arrangeShelves,
	isGroupBy,
	isSortBy,
	monthLabel,
	ratingLabel,
	type ShelfBook,
	sortBooks,
	titleSortKey,
	toDateKey,
} from './shelving';

const book = (overrides: Partial<ShelfBook> & Pick<ShelfBook, 'id'>): ShelfBook => ({
	title: overrides.id,
	author: 'Author',
	genre: 'Fiction',
	rating: 4,
	readScore: 'Must Read',
	reviewDate: '2026-01-01',
	...overrides,
});

const books: ShelfBook[] = [
	book({ id: 'dcc', title: 'Dungeon Crawler Carl', author: 'Matt Dinniman', rating: 4, reviewDate: '2026-08-12' }),
	book({ id: 'gate', title: 'The Gate of the Feral Gods', author: 'Matt Dinniman', rating: 3, readScore: 'Worth Reading', reviewDate: '2026-08-30' }),
	book({ id: 'parade', title: 'A Parade of Horribles', author: 'Matt Dinniman', rating: 5, reviewDate: '2026-10-11' }),
	book({ id: 'broke', title: 'How Countries Go Broke', author: 'Ray Dalio', genre: 'Non-Fiction', rating: 4, reviewDate: '2026-08-18' }),
	book({ id: 'nations', title: 'Why Nations Fail', author: 'Acemoglu & Robinson', genre: 'Non-Fiction', rating: 5, reviewDate: '2024-01-15' }),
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
