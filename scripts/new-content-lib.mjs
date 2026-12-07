// Turns answers from `npm run new` into Markdown files that match the rules in src/content.config.ts.
// No questions are asked here, so every function can be unit tested.
// Anything left blank becomes a "TODO:" placeholder, which `npm run portfolio:check` lists until it is written.

import { load } from 'js-yaml';
import { normaliseTags, slugify, SUGGESTED_TAGS, toDateKey } from '../src/utils/shelving.ts';

/** Today's date as YYYY-MM-DD. */
export const today = () => toDateKey(new Date());

/** True for a real calendar date written YYYY-MM-DD. */
export function isDateKey(value) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const [year, month, day] = value.split('-').map(Number);
	const date = new Date(year, month - 1, day);
	return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** True for a full web address starting http:// or https://. */
export function isUrl(value) {
	try {
		return ['http:', 'https:'].includes(new URL(value).protocol);
	} catch {
		return false;
	}
}

/**
 * A YAML string in single quotes. Inside single quotes YAML treats everything literally
 * (colons, # and " are all safe); the only character to escape is ' itself, written ''.
 */
export function yamlString(value) {
	return `'${String(value).replace(/\s*\n\s*/g, ' ').trim().replace(/'/g, "''")}'`;
}

/** A multi-line YAML value ("|" keeps the line breaks), indented under its key. */
function yamlBlock(key, text) {
	const lines = text.replace(/\r\n/g, '\n').trimEnd().split('\n');
	return `${key}: |\n${lines.map((line) => (line ? `  ${line}` : '')).join('\n')}`;
}

function yamlList(key, items) {
	return items.length ? `${key}:\n${items.map((item) => `  - ${yamlString(item)}`).join('\n')}` : `${key}: []`;
}

/** The text, or a TODO placeholder when it was left blank. */
const orTodo = (value, todo) => (value?.trim() ? value.trim() : `TODO: ${todo}`);

/** Splits "Astro, TypeScript ,  Vitest" into ['Astro', 'TypeScript', 'Vitest']. */
export function splitList(value) {
	return value
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean);
}

/** The tags listed in a book file's front matter (empty if it has none or cannot be read). */
export function tagsInFile(content) {
	try {
		const tags = load(content.split(/^---\s*$/m)[1] ?? '')?.tags;
		return Array.isArray(tags) ? tags.map(String) : [];
	} catch {
		return [];
	}
}

/** Tags to offer as tick boxes: ones books already use (A–Z), then unused suggestions (A–Z). */
export function tagChoices(usedTags) {
	const used = normaliseTags(usedTags, []).sort((a, b) => a.localeCompare(b, 'en'));
	const usedSlugs = new Set(used.map(slugify));
	const suggested = SUGGESTED_TAGS.filter((tag) => !usedSlugs.has(slugify(tag))).sort((a, b) => a.localeCompare(b, 'en'));
	return [...used, ...suggested];
}

/** A file name that is not taken yet: name.md, then name-2.md, name-3.md... */
export function uniqueFileName(slug, existingFiles) {
	const base = slug || 'untitled';
	let name = `${base}.md`;
	for (let n = 2; existingFiles.includes(name); n++) name = `${base}-${n}.md`;
	return name;
}

const frontmatter = (lines) => `---\n${lines.filter((line) => line !== undefined).join('\n')}\n---\n`;

const todoSections = (headings) => headings.map(([heading, todo]) => `\n## ${heading}\n\n**TODO:** ${todo}\n`).join('');

const evidenceComment = [
	'# evidence:',
	'#   - image: ../../assets/evidence/your-photo.jpg',
	"#     alt: 'Describe what the image shows'",
	"#     caption: 'Optional caption'",
];

// ---------- One builder per kind of content. Each returns { folder, slug, content }. ----------

export function buildBook(a) {
	const content = frontmatter([
		`title: ${yamlString(a.title)}`,
		`author: ${yamlString(a.author)}`,
		`genre: ${yamlString(a.genre)}`,
		`tags: [${a.tags.map(yamlString).join(', ')}]`,
		a.isbn ? `isbn: ${yamlString(a.isbn)}` : "# isbn: '9780000000000' # finds the cover automatically",
		`rating: ${a.rating}`,
		`readScore: ${yamlString(a.readScore)}`,
		`verdict: ${yamlString(orTodo(a.verdict, 'one sentence summing up the book'))}`,
		`reviewDate: ${a.reviewDate}`,
		yamlBlock('reviewText', orTodo(a.reviewText, 'write your review')),
		a.quotes.length ? yamlList('quotes', a.quotes) : undefined,
		a.favouriteCharacter ? `favouriteCharacter: ${yamlString(a.favouriteCharacter)}` : undefined,
	]);
	return { folder: 'books', slug: slugify(a.title), content };
}

export function buildProject(a) {
	const content =
		frontmatter([
			`title: ${yamlString(a.title)}`,
			`summary: ${yamlString(orTodo(a.summary, 'One or two sentences describing the project.'))}`,
			yamlList('tech', a.tech),
			a.repoUrl ? `repoUrl: ${yamlString(a.repoUrl)}` : undefined,
			a.liveUrl ? `liveUrl: ${yamlString(a.liveUrl)}` : undefined,
			`date: ${a.date}`,
			`featured: ${a.featured}`,
			`# image: ../../assets/projects/${slugify(a.title)}.png`,
			"# imageAlt: 'Describe the screenshot'",
		]) + todoSections([
			['What I built', 'Describe what you built.'],
			['What I learned', 'What did you learn building it?'],
		]);
	return { folder: 'projects', slug: slugify(a.title), content };
}

export function buildTalk(a) {
	const content =
		frontmatter([
			`speaker: ${yamlString(a.speaker)}`,
			`event: ${yamlString(a.event)}`,
			`date: ${a.date}`,
			...evidenceComment,
		]) + todoSections([
			['Key message', 'What was the key message?'],
			['What surprised me', 'What surprised you?'],
			['What challenged me', 'What challenged your thinking?'],
			['How it influenced me', 'How has it influenced you?'],
		]);
	return { folder: 'talks', slug: slugify(`${a.speaker} ${a.event}`), content };
}

export function buildActivity(a) {
	const content = frontmatter([
		`title: ${yamlString(a.title)}`,
		`kind: ${yamlString(a.kind)}`,
		a.date ? `date: ${a.date}` : '# date: 2026-01-01',
		`situation: ${yamlString(orTodo(a.situation, 'Situation: what was the activity, and why did you do it?'))}`,
		`learning: ${yamlString(orTodo(a.learning, 'Learning: what did you learn?'))}`,
		`application: ${yamlString(orTodo(a.application, 'Application: how have you applied it?'))}`,
		`nextStep: ${yamlString(orTodo(a.nextStep, 'Next step: what will you do next?'))}`,
		...evidenceComment,
	]);
	return { folder: 'activities', slug: slugify(a.title), content };
}

export function buildGoal(a) {
	const actions = a.actions.length ? a.actions : ['TODO: an action you will take'];
	const content = frontmatter([
		`title: ${yamlString(a.title)}`,
		`why: ${yamlString(orTodo(a.why, 'Why does this goal matter to you?'))}`,
		yamlList('actions', actions),
		`targetDate: ${a.targetDate}`,
	]);
	return { folder: 'goals', slug: slugify(a.title), content };
}

export function buildResource(a) {
	const content = frontmatter([
		`title: ${yamlString(a.title)}`,
		`type: ${yamlString(a.type)}`,
		`url: ${yamlString(a.url)}`,
		`annotation: ${yamlString(orTodo(a.annotation, 'How will this resource help you?'))}`,
	]);
	return { folder: 'resources', slug: slugify(a.title), content };
}
