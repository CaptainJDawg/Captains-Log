import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import {
	buildActivity,
	buildBook,
	buildGoal,
	buildProject,
	buildResource,
	buildTalk,
	isDateKey,
	isUrl,
	splitList,
	tagChoices,
	tagsInFile,
	uniqueFileName,
	yamlString,
} from './new-content-lib.mjs';

/** Reads back the YAML between the --- lines, the way the site does. */
const fields = (content) => load(content.split('---\n')[1]);

const book = {
	title: "Carl's Doomsday Scenario",
	author: 'Matt Dinniman',
	genre: 'Fiction',
	tags: ['LitRPG', 'Comedy'],
	isbn: '9780593820254',
	rating: 4.5,
	readScore: 'Must Read',
	verdict: 'Funny: and # dark, with "quotes"',
	reviewDate: '2026-12-07',
	reviewText: 'First paragraph.\n\nSecond paragraph: with a colon.',
	quotes: ["It's a quote", 'Another: one'],
	favouriteCharacter: 'Donut',
};

describe('yamlString', () => {
	it('survives apostrophes, colons, hashes and quotes', () => {
		const tricky = `It's "fine": really # not a comment`;
		expect(load(`value: ${yamlString(tricky)}`)).toEqual({ value: tricky });
	});

	it('keeps single-line fields on one line', () => {
		expect(yamlString('one\n  two')).toBe("'one two'");
	});
});

describe('buildBook', () => {
	it('writes every field so it reads back exactly', () => {
		const { folder, slug, content } = buildBook(book);
		expect(folder).toBe('books');
		expect(slug).toBe('carls-doomsday-scenario');
		expect(fields(content)).toEqual({
			...book,
			reviewDate: new Date('2026-12-07'),
			reviewText: 'First paragraph.\n\nSecond paragraph: with a colon.\n',
		});
	});

	it('uses TODO placeholders for writing left blank and leaves optional fields out', () => {
		const { content } = buildBook({ ...book, isbn: '', verdict: '', reviewText: '', quotes: [], favouriteCharacter: '', tags: [] });
		const data = fields(content);
		expect(data.verdict).toMatch(/^TODO:/);
		expect(data.reviewText).toMatch(/^TODO:/);
		expect(data.tags).toEqual([]);
		expect(data).not.toHaveProperty('isbn');
		expect(data).not.toHaveProperty('quotes');
		expect(content).toContain('# isbn:');
	});
});

describe('other builders', () => {
	it('builds a project with headings to write under', () => {
		const { folder, content } = buildProject({
			title: 'Weather App',
			summary: '',
			tech: ['Astro', 'TypeScript'],
			repoUrl: 'https://github.com/example/weather',
			liveUrl: '',
			date: '2026-11-01',
			featured: true,
		});
		expect(folder).toBe('projects');
		expect(fields(content)).toMatchObject({ title: 'Weather App', tech: ['Astro', 'TypeScript'], featured: true });
		expect(fields(content)).not.toHaveProperty('liveUrl');
		expect(content).toContain('## What I built');
	});

	it('names a talk file after the speaker and event', () => {
		const { slug, content } = buildTalk({ speaker: 'Jane Doe', event: 'Careers Day', date: '2026-10-10' });
		expect(slug).toBe('jane-doe-careers-day');
		expect(content).toContain('## Key message');
	});

	it('fills blank activity reflections with TODOs', () => {
		const data = fields(buildActivity({ title: 'Git Workshop', kind: 'workshop', date: '', situation: 'Did it', learning: '', application: '', nextStep: '' }).content);
		expect(data).toMatchObject({ kind: 'workshop', situation: 'Did it' });
		expect(data.learning).toMatch(/^TODO:/);
		expect(data).not.toHaveProperty('date');
	});

	it('gives a goal at least one action', () => {
		expect(fields(buildGoal({ title: 'Learn Rust', why: '', actions: [], targetDate: '2027-06-01' }).content).actions).toHaveLength(1);
	});

	it('builds a resource', () => {
		expect(fields(buildResource({ title: 'MDN', type: 'Website', url: 'https://developer.mozilla.org/', annotation: 'Docs' }).content)).toEqual({
			title: 'MDN',
			type: 'Website',
			url: 'https://developer.mozilla.org/',
			annotation: 'Docs',
		});
	});
});

describe('tags', () => {
	it('reads the tags from a book file', () => {
		expect(tagsInFile(buildBook(book).content)).toEqual(['LitRPG', 'Comedy']);
		expect(tagsInFile('no front matter')).toEqual([]);
	});

	it('offers used tags first, then unused suggestions, without repeats', () => {
		const choices = tagChoices(['Pirates', 'comedy', 'Comedy']);
		expect(choices.slice(0, 2)).toEqual(['comedy', 'Pirates']);
		expect(choices.filter((tag) => tag.toLowerCase() === 'comedy')).toHaveLength(1);
	});
});

describe('helpers', () => {
	it('checks dates are real', () => {
		expect(isDateKey('2026-12-07')).toBe(true);
		expect(isDateKey('2026-02-30')).toBe(false);
		expect(isDateKey('7/12/2026')).toBe(false);
	});

	it('checks links', () => {
		expect(isUrl('https://example.org')).toBe(true);
		expect(isUrl('example.org')).toBe(false);
	});

	it('splits comma lists and picks a free file name', () => {
		expect(splitList(' Astro, TypeScript ,, Vitest ')).toEqual(['Astro', 'TypeScript', 'Vitest']);
		expect(uniqueFileName('goal', ['goal.md', 'goal-2.md'])).toBe('goal-3.md');
		expect(uniqueFileName('', [])).toBe('untitled.md');
	});
});
