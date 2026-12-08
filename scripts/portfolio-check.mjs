// `npm run portfolio:check`: run before submitting. Reports word counts per section against
// the brief's ranges, leftover placeholders, missing evidence and a missing CV.
// Exits with code 1 if anything needs attention.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { findPlaceholders, missingEvidence, sectionWordCounts, splitFrontmatter, totalWordCount } from './portfolio-check-lib.mjs';

const root = process.cwd();
const contentDir = join(root, 'src', 'content');

const readCollection = (name) => {
	const dir = join(contentDir, name);
	if (!existsSync(dir)) return {};
	return Object.fromEntries(
		readdirSync(dir)
			.filter((file) => file.endsWith('.md'))
			.map((file) => [file.replace(/\.md$/, ''), splitFrontmatter(readFileSync(join(dir, file), 'utf8'))]),
	);
};

const content = {
	sections: readCollection('sections'),
	talks: Object.values(readCollection('talks')),
	activities: Object.values(readCollection('activities')),
	goals: Object.values(readCollection('goals')),
	resources: Object.values(readCollection('resources')),
};

let problems = 0;

// 1. Word counts
console.log('\nWord counts (brief range)\n');
const rows = sectionWordCounts(content);
for (const row of rows) {
	const mark = row.status === 'ok' ? '✓' : '✗';
	if (row.status !== 'ok') problems++;
	const label = `${row.order}. ${row.title}`.padEnd(40);
	const range = `${row.min}–${row.max}`.padStart(9);
	console.log(`  ${mark} ${label} ${String(row.words).padStart(4)} words  (${range})${row.status === 'ok' ? '' : `  ${row.status}`}`);
}

const total = totalWordCount(rows);
if (total.status !== 'ok') problems++;
console.log(`  ${'─'.repeat(70)}`);
console.log(
	`  ${total.status === 'ok' ? '✓' : '✗'} ${'Whole portfolio'.padEnd(40)} ${String(total.words).padStart(4)} words  (${`${total.min}–${total.max}`.padStart(9)})${total.status === 'ok' ? '' : `  ${total.status}`}`,
);

// 2. Placeholders in the content you edit (book reviews are not part of the brief)
const filesToScan = [
	...['sections', 'talks', 'activities', 'goals', 'resources', 'projects', 'authors'].flatMap((name) => {
		const dir = join(contentDir, name);
		return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => join(dir, f)) : [];
	}),
];
const placeholders = filesToScan.flatMap((file) =>
	findPlaceholders(readFileSync(file, 'utf8')).map((hit) => ({ ...hit, file: relative(root, file) })),
);
console.log(`\nPlaceholders left: ${placeholders.length}\n`);
const byFile = Map.groupBy(placeholders, (hit) => hit.file);
for (const [file, hits] of byFile) {
	const labels = [...new Set(hits.map((hit) => hit.label))].join(', ');
	console.log(`  ✗ ${file}  lines ${hits.map((hit) => hit.line).join(', ')}  (${labels})`);
}
problems += placeholders.length;

// 3. Evidence and files the brief asks for
const other = [...missingEvidence(content)];
if (!existsSync(join(root, 'public', 'cv.pdf'))) other.push('Add your CV as public/cv.pdf.');
const author = readCollection('authors')['jonathan-murphy'];
if (author && !author.data.photo) other.push('Add a professional photo (set `photo` in src/content/authors/jonathan-murphy.md).');
console.log(`\nOther checks: ${other.length ? `${other.length} to fix` : 'all good'}\n`);
for (const item of other) console.log(`  ✗ ${item}`);
problems += other.length;

console.log(problems ? `\n${problems} item(s) to fix before submitting.\n` : '\nReady to submit. ✓\n');
process.exitCode = problems ? 1 : 0;
