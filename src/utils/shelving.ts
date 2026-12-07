// How the bookcase groups books onto shelves and orders them along each shelf.
// Pure functions with no Astro imports, so the build (default view) and the
// browser script (when a visitor changes the order) share exactly the same rules.

export const GENRES = ['Fiction', 'Non-Fiction', 'Fantasy'] as const;
export const READ_SCORES = ['Must Read', 'Worth Reading', 'If you have time', 'Skip'] as const; // best first

// Suggested tags. A book can use any tag: the bookshelf makes a filter chip for every tag
// the books use. These suggestions also get a chip (with a count of 0) before any book uses
// them, and `npm run new` offers them as tick boxes. Tags match whatever their capitals,
// so 'pirates' and 'Pirates' are one tag.
// ("Fantasy" is a genre, so it is filtered by genre rather than repeated as a tag.)
export const SUGGESTED_TAGS = [
	'Comedy',
	'Crime',
	'Dystopian',
	'Historical Fiction',
	'Horror',
	'LitRPG',
	'Mystery',
	'Romance',
	'Science Fiction',
	'Thriller',
	'Young Adult',
	'Biography',
	'Economics',
	'Finance',
	'History',
	'Philosophy',
	'Politics',
	'Psychology',
	'Science',
	'Self-Help',
	'Technology',
	'True Crime',
] as const;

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
	tags: string[];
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
export const NO_MATCHES_MESSAGE = 'No books on the shelf match these filters yet';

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

/**
 * Groups books onto shelves and orders each shelf.
 * keepEmpty: show the always-present genre shelves even with no books (off while filtering).
 */
export function arrangeShelves(books: ShelfBook[], groupBy: GroupBy, sortBy: SortBy, keepEmpty = true): Shelf[] {
	const grouping = GROUPINGS[groupBy];
	const shelves = new Map<string, ShelfBook[]>((keepEmpty ? (grouping.fixedKeys ?? []) : []).map((key) => [key, []]));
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

// ----- Filtering -----

/** 'Science Fiction' -> 'science-fiction', 'Acemoglu & Robinson' -> 'acemoglu-robinson'. Used in addresses and file names. */
export function slugify(text: string): string {
	return text
		.toLowerCase()
		.replace(/['’]/g, '') // "Carl's" -> "carls", not "carl-s"
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/**
 * How chosen tags combine: 'any' shows books with at least one of them (or),
 * 'all' only books that have every one (and).
 */
export const TAG_MATCHES = ['any', 'all'] as const;
export type TagMatch = (typeof TAG_MATCHES)[number];

/** Chosen filters, as slugs. An empty list (or empty author) means "no filter". */
export type Filters = {
	tags: string[];
	tagMatch: TagMatch;
	genres: string[];
	author: string;
};

export const NO_FILTERS: Filters = { tags: [], tagMatch: 'any', genres: [], author: '' };

export function isFiltered(filters: Filters): boolean {
	return filters.tags.length > 0 || filters.genres.length > 0 || filters.author !== '';
}

/**
 * A book shows if it passes every kind of filter in use.
 * Tags follow the visitor's any/all choice. Genres are always "any": a book has only one genre.
 */
export function matchesFilters(book: ShelfBook, filters: Filters): boolean {
	const bookTags = book.tags.map(slugify);
	const hasTag = (tag: string) => bookTags.includes(tag);
	const tagOk =
		filters.tags.length === 0 || (filters.tagMatch === 'all' ? filters.tags.every(hasTag) : filters.tags.some(hasTag));
	const genreOk = filters.genres.length === 0 || filters.genres.includes(slugify(book.genre));
	const authorOk = filters.author === '' || slugify(book.author) === filters.author;
	return tagOk && genreOk && authorOk;
}

export function filterBooks(books: ShelfBook[], filters: Filters): ShelfBook[] {
	return books.filter((book) => matchesFilters(book, filters));
}

export type FilterOption = { value: string; label: string; count: number };

/**
 * Every tag the books use plus every suggested tag, each with its book count:
 * tags in use first, then the rest, each A–Z. Tags differing only in capitals are merged.
 */
export function tagOptions(books: ShelfBook[]): FilterOption[] {
	const labels = new Map<string, string>(); // slug -> how the tag is shown
	for (const tag of [...SUGGESTED_TAGS, ...books.flatMap((book) => book.tags)]) {
		if (!labels.has(slugify(tag))) labels.set(slugify(tag), tag.trim());
	}
	return [...labels]
		.map(([value, label]) => ({ value, label, count: books.filter((book) => book.tags.some((tag) => slugify(tag) === value)).length }))
		.sort((a, b) => Number(b.count > 0) - Number(a.count > 0) || a.label.localeCompare(b.label, 'en'));
}

/**
 * Tidies tags typed for a book: trims them, drops blanks and repeats, and reuses the spelling of a
 * tag that already exists ('pirates' becomes 'Pirates' if a book already uses 'Pirates').
 */
export function normaliseTags(tags: string[], knownTags: readonly string[]): string[] {
	const known = new Map(knownTags.map((tag) => [slugify(tag), tag.trim()]));
	const result = new Map<string, string>();
	for (const raw of tags) {
		const slug = slugify(raw);
		if (slug && !result.has(slug)) result.set(slug, known.get(slug) ?? raw.trim());
	}
	return [...result.values()];
}

export function genreOptions(books: ShelfBook[]): FilterOption[] {
	return GENRES.map((genre) => ({ value: slugify(genre), label: genre, count: books.filter((book) => book.genre === genre).length }));
}

export function authorOptions(books: ShelfBook[]): FilterOption[] {
	const authors = [...new Set(books.map((book) => book.author))].sort((a, b) => a.localeCompare(b, 'en'));
	return authors.map((author) => ({ value: slugify(author), label: author, count: books.filter((book) => book.author === author).length }));
}

/** Reads filters from the address (?tags=comedy,history&match=all&genres=fiction&author=ray-dalio), dropping unknown values. */
export function filtersFromParams(params: URLSearchParams, books: ShelfBook[]): Filters {
	const pick = (key: string, options: FilterOption[]) =>
		(params.get(key) ?? '').split(',').filter((value) => options.some((option) => option.value === value));
	const author = params.get('author') ?? '';
	return {
		tags: pick('tags', tagOptions(books)),
		tagMatch: params.get('match') === 'all' ? 'all' : 'any',
		genres: pick('genres', genreOptions(books)),
		author: authorOptions(books).some((option) => option.value === author) ? author : '',
	};
}

/** Writes filters into the address, leaving out any that are not in use. */
export function writeFilterParams(params: URLSearchParams, filters: Filters): void {
	const set = (key: string, value: string) => (value ? params.set(key, value) : params.delete(key));
	set('tags', filters.tags.join(','));
	set('match', filters.tagMatch === 'all' ? 'all' : ''); // 'any' is the default, so it is left out
	set('genres', filters.genres.join(','));
	set('author', filters.author);
}
