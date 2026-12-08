// Pure helpers for `npm run portfolio:check`. No file access here, so they can be unit-tested.
import { parse } from 'yaml';

/** Splits a Markdown file into its YAML frontmatter (parsed) and body. */
export function splitFrontmatter(text) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
	if (!match) return { data: {}, body: text };
	return { data: parse(match[1]) ?? {}, body: match[2] };
}

/** Counts the words a reader sees in Markdown: ignores syntax, links' URLs, HTML comments and code blocks. */
export function countWords(markdown) {
	const text = String(markdown ?? '')
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/<[^>]+>/g, ' ')
		.replace(/[#>*_`~|]/g, ' ');
	return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

const PLACEHOLDER_PATTERNS = [
	{ pattern: /TODO/, label: 'TODO placeholder' },
	{ pattern: /example\.com/, label: 'example.com placeholder link/email' },
	{ pattern: /your-profile/, label: 'placeholder LinkedIn URL' },
];

/** Lists placeholder text in a file as { line, label, text }. Commented-out YAML lines are ignored. */
export function findPlaceholders(text) {
	const found = [];
	text.split(/\r?\n/).forEach((line, index) => {
		if (/^\s*#/.test(line) && !/^\s*#\s*TODO/.test(line)) return;
		for (const { pattern, label } of PLACEHOLDER_PATTERNS) {
			if (pattern.test(line)) {
				found.push({ line: index + 1, label, text: line.trim() });
				break;
			}
		}
	});
	return found;
}

const joinWords = (...parts) => parts.flat(Infinity).filter(Boolean).join('\n');

/**
 * Words per graded section, counting everything that appears under that section on the site.
 * `content` holds parsed entries: { sections: {id: {data, body}}, talks, activities, goals, resources } (arrays of {data, body}).
 */
export function sectionWordCounts(content) {
	const { sections, talks, activities, goals } = content;
	const extra = {
		'about-me': (s) => joinWords(s.data.skills ?? [], s.data.careerInterests ?? []),
		'learned-from-others': () => joinWords(talks.map((talk) => talk.body)),
		development: () =>
			joinWords(activities.map((a) => [a.data.situation, a.data.learning, a.data.application, a.data.nextStep])),
		// Resource annotations are left out: the brief says Reading & References are not in the word count.
		next: () => joinWords(goals.map((g) => [g.data.title, g.data.why, g.data.actions ?? []])),
	};
	return Object.entries(sections)
		.filter(([, section]) => section.data.order)
		.sort(([, a], [, b]) => a.data.order - b.data.order)
		.map(([id, section]) => {
			const words = countWords(section.body) + countWords(extra[id]?.(section) ?? '');
			const [min, max] = section.data.recommendedWords ?? [0, Infinity];
			const status = words < min ? 'too short' : words > max ? 'too long' : 'ok';
			return { id, order: section.data.order, title: section.data.title, words, min, max, status };
		});
}

/** The brief's recommended length for the whole portfolio, excluding evidence, links, CV and references. */
export const TOTAL_WORDS = { min: 1500, max: 2000 };

/** Adds up the graded sections and checks the total against the brief's 1,500–2,000 words. */
export function totalWordCount(rows) {
	const words = rows.reduce((sum, row) => sum + row.words, 0);
	const status = words < TOTAL_WORDS.min ? 'too short' : words > TOTAL_WORDS.max ? 'too long' : 'ok';
	return { words, ...TOTAL_WORDS, status };
}

/** Evidence the brief asks for that is still missing. */
export function missingEvidence({ talks, activities }) {
	const problems = [];
	for (const kind of ['library-skills', 'assignment-toolkit']) {
		const activity = activities.find((a) => a.data.kind === kind);
		if (activity && !(activity.data.evidence ?? []).length) {
			problems.push(`Section 6: add evidence (certificate/screenshot) to the '${kind}' activity.`);
		}
	}
	const talksWithout = talks.filter((t) => !(t.data.evidence ?? []).length).length;
	if (talksWithout > 0) {
		problems.push(`Section 3: ${talksWithout} talk(s) have no evidence images.`);
	}
	return problems;
}
