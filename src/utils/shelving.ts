// How the bookcase groups books onto shelves and orders them along each shelf.
// Pure functions with no Astro imports, so the build (default view) and the
// browser script (when a visitor changes the order) share exactly the same rules.

export const GENRES = ['Fiction', 'Non-Fiction', 'Fantasy'] as const;
export const READ_SCORES = ['Must Read', 'Worth Reading', 'If you have time', 'Skip'] as const; // best first

export type Genre = (typeof GENRES)[number];
export type ReadScore = (typeof READ_SCORES)[number];

// The fields the bookcase needs, as plain data the browser can read from JSON.
export type ShelfBook = {
	id: string;
	title: string;
	author: string;
	genre: Genre;
	rating: number;
	readScore: ReadScore;
	reviewDate: string; // YYYY-MM-DD
};

export const GROUP_OPTIONS = [
	{ value: 'genre', label: 'Genre' },
	{ value: 'readScore', label: 'Read score' },
	{ value: 'month', label: 'Review month' },
	{ value: 'author', label: 'Author' },
	{ value: 'rating', label: 'Star rating' },
] as const;

export const SORT_OPTIONS = [
	{ value: 'oldest', label: 'Oldest review' },
	{ value: 'newest', label: 'Newest review' },
	{ value: 'rating', label: 'Rating' },
	{ value: 'title', label: 'Title A–Z' },
] as const;

export type GroupBy = (typeof GROUP_OPTIONS)[number]['value'];
export type SortBy = (typeof SORT_OPTIONS)[number]['value'];

export const DEFAULT_GROUP: GroupBy = 'genre';
export const DEFAULT_SORT: SortBy = 'oldest';

export type Shelf = {
	key: string;
	label: string;
	bookIds: string[];
};

export const EMPTY_SHELF_MESSAGE = 'A new shelf waiting to be filled';

const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
];

/** A Date as YYYY-MM-DD in local time (matching how formatDate shows review dates). */
export function toDateKey(date: Date): string {
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 'YYYY-MM-DD' -> 'October 2026'. Fixed English names so build and browser always agree. */
export function monthLabel(dateKey: string): string {
	const [year, month] = dateKey.split('-');
	return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** Title for alphabetical sorting, ignoring a leading "The", "A" or "An". */
export function titleSortKey(title: string): string {
	return title.replace(/^(the|an?)\s+/i, '').toLowerCase();
}

export function ratingLabel(rating: number): string {
	return `${rating} ${rating === 1 ? 'star' : 'stars'}`;
}

const byTitle = (a: ShelfBook, b: ShelfBook) => titleSortKey(a.title).localeCompare(titleSortKey(b.title), 'en');

const COMPARATORS: Record<SortBy, (a: ShelfBook, b: ShelfBook) => number> = {
	oldest: (a, b) => a.reviewDate.localeCompare(b.reviewDate) || byTitle(a, b),
	newest: (a, b) => b.reviewDate.localeCompare(a.reviewDate) || byTitle(a, b),
	rating: (a, b) => b.rating - a.rating || byTitle(a, b),
	title: byTitle,
};

export function sortBooks(books: ShelfBook[], sortBy: SortBy): ShelfBook[] {
	return [...books].sort(COMPARATORS[sortBy]);
}

type Grouping = {
	key: (book: ShelfBook) => string;
	label: (key: string) => string;
	// Shelf order: compares two shelf keys.
	order: (a: string, b: string) => number;
	// Shelves that always appear, even when empty (only genres do).
	fixedKeys?: readonly string[];
};

const indexIn = (list: readonly string[]) => (a: string, b: string) => list.indexOf(a) - list.indexOf(b);

const GROUPINGS: Record<GroupBy, Grouping> = {
	genre: { key: (book) => book.genre, label: (key) => key, order: indexIn(GENRES), fixedKeys: GENRES },
	readScore: { key: (book) => book.readScore, label: (key) => key, order: indexIn(READ_SCORES) },
	month: {
		key: (book) => book.reviewDate.slice(0, 7),
		label: (key) => monthLabel(`${key}-01`),
		order: (a, b) => b.localeCompare(a), // newest month first
	},
	author: { key: (book) => book.author, label: (key) => key, order: (a, b) => a.localeCompare(b, 'en') },
	rating: {
		key: (book) => String(book.rating),
		label: (key) => ratingLabel(Number(key)),
		order: (a, b) => Number(b) - Number(a), // highest first
	},
};

/** Groups books onto shelves and orders each shelf. */
export function arrangeShelves(books: ShelfBook[], groupBy: GroupBy, sortBy: SortBy): Shelf[] {
	const grouping = GROUPINGS[groupBy];
	const shelves = new Map<string, ShelfBook[]>((grouping.fixedKeys ?? []).map((key) => [key, []]));
	for (const book of books) {
		const key = grouping.key(book);
		shelves.set(key, [...(shelves.get(key) ?? []), book]);
	}
	return [...shelves.keys()].sort(grouping.order).map((key) => ({
		key,
		label: grouping.label(key),
		bookIds: sortBooks(shelves.get(key) ?? [], sortBy).map((book) => book.id),
	}));
}

export function isGroupBy(value: unknown): value is GroupBy {
	return GROUP_OPTIONS.some((option) => option.value === value);
}

export function isSortBy(value: unknown): value is SortBy {
	return SORT_OPTIONS.some((option) => option.value === value);
}
