// `npm run new`: answer a few questions and get a correctly formatted content file.
// The choices (genres, tags, read scores, activity kinds) come from the same files the build checks,
// so a file made here always passes the content rules. Leave text blank to get a TODO placeholder.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkbox, confirm, editor, input, number, select } from '@inquirer/prompts';
import { ACTIVITY_KINDS, RESOURCE_TYPES } from '../src/utils/contentOptions.ts';
import { LIMITS } from '../src/utils/portfolioRules.ts';
import { GENRES, normaliseTags, READ_SCORES } from '../src/utils/shelving.ts';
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
	today,
	uniqueFileName,
} from './new-content-lib.mjs';

const contentDir = join('src', 'content');
const required = (value) => value.trim() !== '' || 'This one is needed.';
const optionalUrl = (value) => !value.trim() || isUrl(value.trim()) || 'Use a full address starting https://';
const date = (message, fallback = today()) =>
	input({ message: `${message} (YYYY-MM-DD)`, default: fallback, validate: (v) => isDateKey(v) || 'Use YYYY-MM-DD, e.g. 2026-12-07' });

/** Asks for items one at a time until a blank answer. */
async function list(message, max = Infinity) {
	const items = [];
	while (items.length < max) {
		const item = (await input({ message: `${message} ${items.length ? '(leave blank to finish)' : '(leave blank to skip)'}` })).trim();
		if (!item) break;
		items.push(item);
	}
	return items;
}

/** Long text: optionally opens a text editor (Notepad on Windows); blank means a TODO placeholder. */
async function longText(message) {
	const now = await confirm({ message: `Write the ${message} now? (opens a text editor; No leaves a TODO)`, default: false });
	return now ? editor({ message: `${message}: save and close the editor when done` }) : '';
}

/** Tick existing or suggested tags, then type any new ones. */
async function askTags() {
	const booksDir = join(contentDir, 'books');
	const used = readdirSync(booksDir)
		.filter((file) => file.endsWith('.md'))
		.flatMap((file) => tagsInFile(readFileSync(join(booksDir, file), 'utf8')));
	const choices = tagChoices(used);
	const ticked = await checkbox({
		message: 'Tags (space to tick, enter when done)',
		choices: choices.map((value) => ({ value })),
		pageSize: 12,
	});
	const typed = splitList(await input({ message: 'Any new tags? Separate with commas (optional)' }));
	// Reuse existing spellings, so 'pirates' joins an existing 'Pirates' rather than making a second tag.
	return normaliseTags([...ticked, ...typed], choices);
}

const askers = {
	book: async () =>
		buildBook({
			title: await input({ message: 'Book title', validate: required }),
			author: await input({ message: 'Author', validate: required }),
			genre: await select({ message: 'Genre', choices: GENRES.map((value) => ({ value })) }),
			tags: await askTags(),
			isbn: (await input({ message: 'ISBN, used to find the cover (optional)' })).replace(/[^0-9Xx]/g, ''),
			rating: await number({ message: 'Star rating (0-5, halves allowed)', min: 0, max: 5, step: 0.5, required: true }),
			readScore: await select({ message: 'Read score', choices: READ_SCORES.map((value) => ({ value })) }),
			verdict: await input({ message: 'Verdict: one sentence (optional)', validate: (v) => v.length <= 160 || `Keep it to 160 characters (now ${v.length})` }),
			reviewDate: await date('Review date'),
			reviewText: await longText('review'),
			quotes: await list('Favourite quote', 10),
			favouriteCharacter: (await input({ message: 'Favourite character (optional)' })).trim(),
		}),

	project: async () =>
		buildProject({
			title: await input({ message: 'Project name', validate: required }),
			summary: await input({ message: 'Summary: one or two sentences (optional)' }),
			tech: splitList(
				await input({ message: 'Technologies used, separated by commas (e.g. Astro, TypeScript)', validate: (v) => splitList(v).length > 0 || 'Name at least one.' }),
			),
			repoUrl: (await input({ message: 'Code link, e.g. GitHub (optional)', validate: optionalUrl })).trim(),
			liveUrl: (await input({ message: 'Live site link (optional)', validate: optionalUrl })).trim(),
			date: await date('Date'),
			featured: await confirm({ message: 'Feature it on the homepage?', default: false }),
		}),

	talk: async () =>
		buildTalk({
			speaker: await input({ message: 'Speaker', validate: required }),
			event: await input({ message: 'Event', validate: required }),
			date: await date('Date of the talk'),
		}),

	activity: async () =>
		buildActivity({
			title: await input({ message: 'Activity name', validate: required }),
			kind: await select({ message: 'Kind of activity', choices: ACTIVITY_KINDS.map((value) => ({ value })) }),
			date: (await input({ message: 'Date (YYYY-MM-DD, optional)', validate: (v) => !v || isDateKey(v) || 'Use YYYY-MM-DD' })).trim(),
			situation: await input({ message: 'Situation (optional)' }),
			learning: await input({ message: 'Learning (optional)' }),
			application: await input({ message: 'Application (optional)' }),
			nextStep: await input({ message: 'Next step (optional)' }),
		}),

	goal: async () =>
		buildGoal({
			title: await input({ message: 'Goal', validate: required }),
			why: await input({ message: 'Why it matters (optional)' }),
			actions: await list('An action you will take'),
			targetDate: await date('Target date', `${new Date().getFullYear() + 1}-06-01`),
		}),

	resource: async () => {
		const type = await select({ message: 'Type', choices: [...RESOURCE_TYPES, 'Other'].map((value) => ({ value })) });
		return buildResource({
			title: await input({ message: 'Resource title', validate: required }),
			type: type === 'Other' ? await input({ message: 'What type is it?', validate: required }) : type,
			url: (await input({ message: 'Link', validate: (v) => isUrl(v.trim()) || 'Use a full address starting https://' })).trim(),
			annotation: await input({ message: 'How will it help you? (optional)' }),
		});
	},
};

const kinds = [
	{ value: 'book', name: 'Book review', folder: 'books' },
	{ value: 'project', name: 'Project', folder: 'projects' },
	{ value: 'talk', name: 'Talk or event (Section 3)', folder: 'talks' },
	{ value: 'activity', name: 'Development activity (Section 6)', folder: 'activities' },
	{ value: 'goal', name: 'Goal (Section 7)', folder: 'goals' },
	{ value: 'resource', name: 'Resource (Section 7)', folder: 'resources' },
];

try {
	const kind = await select({ message: 'What are you adding?', choices: kinds.map(({ value, name }) => ({ value, name })) });
	const { folder } = kinds.find((k) => k.value === kind);
	const existing = readdirSync(join(contentDir, folder)).filter((file) => file.endsWith('.md'));

	// Warn before going past the brief's limit, which would make the build fail.
	const max = LIMITS[folder]?.max;
	if (max && existing.length >= max) {
		const carryOn = await confirm({
			message: `You already have ${existing.length} ${folder} (the brief allows at most ${max}), so another one will make the build fail. You could fill in or replace an existing file instead. Add it anyway?`,
			default: false,
		});
		if (!carryOn) process.exit(0);
	}

	const { slug, content } = await askers[kind]();
	const path = join(contentDir, folder, uniqueFileName(slug, existing));
	if (existsSync(path)) throw new Error(`${path} already exists.`);
	writeFileSync(path, content);

	const todos = (content.match(/TODO/g) ?? []).length;
	console.log(`\n✓ Created ${relative('.', path)}`);
	if (todos) console.log(`  It has ${todos} TODO placeholder(s) to fill in: open the file and replace them.`);
	console.log('  Preview it with: npm run dev');
} catch (error) {
	// Ctrl+C while answering: stop quietly without creating anything.
	if (error instanceof Error && error.name === 'ExitPromptError') {
		console.log('\nCancelled. Nothing was created.');
	} else {
		throw error;
	}
}
