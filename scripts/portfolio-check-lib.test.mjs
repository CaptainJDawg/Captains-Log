import { describe, expect, it } from 'vitest';
import { countWords, findPlaceholders, missingEvidence, sectionWordCounts, totalWordCount, splitFrontmatter } from './portfolio-check-lib.mjs';

describe('splitFrontmatter', () => {
	it('parses YAML and returns the body', () => {
		const { data, body } = splitFrontmatter("---\ntitle: 'Hi'\norder: 2\n---\n\nBody text\n");
		expect(data).toEqual({ title: 'Hi', order: 2 });
		expect(body.trim()).toBe('Body text');
	});

	it('treats a file without frontmatter as all body', () => {
		expect(splitFrontmatter('Just text')).toEqual({ data: {}, body: 'Just text' });
	});
});

describe('countWords', () => {
	it('counts words and ignores Markdown syntax', () => {
		expect(countWords('## My values\n\n**Honesty** matters - a lot.')).toBe(6);
	});

	it('counts link text but not URLs, and skips comments and images', () => {
		expect(countWords('See [the guide](https://example.com/x) <!-- hidden note --> ![alt](a.png)')).toBe(3);
	});

	it('handles empty input', () => {
		expect(countWords('')).toBe(0);
		expect(countWords(undefined)).toBe(0);
	});
});

describe('findPlaceholders', () => {
	it('finds TODOs, example.com and the LinkedIn placeholder with line numbers', () => {
		const text = "**TODO:** write this\nfine line\nurl: 'https://example.com/'\nurl: 'https://www.linkedin.com/in/your-profile/'";
		expect(findPlaceholders(text).map((p) => [p.line, p.label])).toEqual([
			[1, 'TODO placeholder'],
			[3, 'example.com placeholder link/email'],
			[4, 'placeholder LinkedIn URL'],
		]);
	});

	it('ignores commented-out YAML examples but keeps commented TODOs', () => {
		expect(findPlaceholders("#   - image: ../../assets/example.com.png\n# TODO: add photo")).toHaveLength(1);
	});
});

const entry = (data, body = '') => ({ data, body });

describe('sectionWordCounts', () => {
	const content = {
		sections: {
			next: entry({ title: 'Next', order: 7, recommendedWords: [3, 10] }, 'Intro words here'),
			'about-me': entry({ title: 'About', order: 1, recommendedWords: [5, 6], skills: ['Python'] }, 'One two'),
			declarations: entry({ title: 'Declarations' }, 'Not graded'),
		},
		talks: [],
		activities: [],
		goals: [entry({ title: 'Goal', why: 'Because', actions: ['Act now'] })],
		resources: [entry({ title: 'Book', annotation: 'Useful' })],
	};

	it('orders graded sections, adds related content and flags ranges', () => {
		expect(sectionWordCounts(content)).toEqual([
			{ id: 'about-me', order: 1, title: 'About', words: 3, min: 5, max: 6, status: 'too short' },
			{ id: 'next', order: 7, title: 'Next', words: 7, min: 3, max: 10, status: 'ok' }, // resources not counted
		]);
	});
});

describe('totalWordCount', () => {
	it("checks the whole portfolio against the brief's 1,500–2,000 words", () => {
		const rows = (...words) => words.map((n) => ({ words: n }));
		expect(totalWordCount(rows(1000, 499))).toMatchObject({ words: 1499, status: 'too short' });
		expect(totalWordCount(rows(1500))).toMatchObject({ words: 1500, min: 1500, max: 2000, status: 'ok' });
		expect(totalWordCount(rows(2000, 1)).status).toBe('too long');
	});
});

describe('missingEvidence', () => {
	it('flags required activities and talks without evidence', () => {
		const problems = missingEvidence({
			activities: [entry({ kind: 'library-skills', evidence: [{}] }), entry({ kind: 'assignment-toolkit' })],
			talks: [entry({ evidence: [] }), entry({ evidence: [{}] })],
		});
		expect(problems).toEqual([
			"Section 6: add evidence (certificate/screenshot) to the 'assignment-toolkit' activity.",
			'Section 3: 1 talk(s) have no evidence images.',
		]);
	});
});
