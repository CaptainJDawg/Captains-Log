// The contribution graph from a GitHub profile, fetched at build time.
// It asks GitHub's GraphQL API for the same calendar the profile page draws, so the counts and shades match:
// commits, pull requests, issues, reviews and (if the profile shows them) private contributions.
// GitHub requires a token for this API. Without one, or if GitHub can't be reached, the result is null
// and the page simply leaves the graph out, so an outage never breaks the build.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export type CalendarDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4; inRange: boolean };
export type CalendarWeek = CalendarDay[];

export type Contributions = {
	username: string;
	/** GitHub's own total for the year, as shown above the profile graph. */
	total: number;
	/** Sunday-to-Saturday columns, oldest first. Slots outside the year are inRange: false. */
	weeks: CalendarWeek[];
	fetchedAt: string;
};

// ---------- Turning GitHub's answer into calendar columns ----------

type ApiDay = { date: string; weekday: number; contributionCount: number; contributionLevel: string };
type ApiCalendar = { totalContributions: number; weeks: { contributionDays: ApiDay[] }[] };

/** GitHub names its shades; these are the 0-4 levels the graph's colours use. */
const LEVELS: Record<string, CalendarDay['level']> = {
	NONE: 0,
	FIRST_QUARTILE: 1,
	SECOND_QUARTILE: 2,
	THIRD_QUARTILE: 3,
	FOURTH_QUARTILE: 4,
};

/**
 * GitHub's first and last weeks are partial (the year rarely starts on a Sunday).
 * Each day goes in the slot for its weekday (0 = Sunday), and empty slots are filled as out of range,
 * so every column has 7 days and the squares line up.
 */
export function toCalendar(calendar: ApiCalendar): CalendarWeek[] {
	return calendar.weeks.map(({ contributionDays }) => {
		const week: CalendarWeek = Array.from({ length: 7 }, () => ({ date: '', count: 0, level: 0, inRange: false }));
		for (const day of contributionDays) {
			week[day.weekday] = { date: day.date, count: day.contributionCount, level: LEVELS[day.contributionLevel] ?? 0, inRange: true };
		}
		return week;
	});
}

/** Contributions per month, oldest first, for the table view. */
export function monthlyTotals(weeks: CalendarWeek[]): { month: string; count: number }[] {
	const totals = new Map<string, number>();
	for (const day of weeks.flat()) {
		if (day.inRange) totals.set(day.date.slice(0, 7), (totals.get(day.date.slice(0, 7)) ?? 0) + day.count);
	}
	return [...totals].map(([month, count]) => ({ month, count }));
}

// ---------- Fetching from GitHub ----------

const QUERY = `query ($login: String!) {
	user(login: $login) {
		contributionsCollection {
			contributionCalendar {
				totalContributions
				weeks { contributionDays { date weekday contributionCount contributionLevel } }
			}
		}
	}
}`;

/** Fetches the past year's contribution calendar for `username`. Returns null if anything goes wrong. */
export async function fetchContributions(
	username: string,
	{ token, fetchFn = fetch, now = new Date() }: { token?: string; fetchFn?: typeof fetch; now?: Date } = {},
): Promise<Contributions | null> {
	if (!token) return null; // GitHub's GraphQL API always needs a token
	try {
		const response = await fetchFn('https://api.github.com/graphql', {
			method: 'POST',
			headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'portfolio-contribution-graph' },
			body: JSON.stringify({ query: QUERY, variables: { login: username } }),
		});
		if (!response.ok) return null;
		// GraphQL reports problems (such as an unknown user) inside a 200 response, so check the data is there.
		const body = (await response.json()) as { data?: { user?: { contributionsCollection: { contributionCalendar: ApiCalendar } } | null } };
		const calendar = body.data?.user?.contributionsCollection.contributionCalendar;
		if (!calendar) return null;
		return { username, total: calendar.totalContributions, weeks: toCalendar(calendar), fetchedAt: now.toISOString() };
	} catch {
		return null;
	}
}

// ---------- Cache, so repeated local builds don't keep asking GitHub ----------

const CACHE_FILE = 'node_modules/.cache/github-contributions.json';
const CACHE_HOURS = 6;

/** Fresh data from GitHub, or a cached copy under 6 hours old. Falls back to an older cache if GitHub fails. */
export async function getContributions(username: string): Promise<Contributions | null> {
	const cached = await readFile(CACHE_FILE, 'utf8')
		.then((text) => JSON.parse(text) as Contributions)
		.catch(() => null);
	// The weeks check skips caches written by the earlier version of this file.
	const usable = cached?.username === username && Array.isArray(cached.weeks) ? cached : null;
	if (usable && Date.now() - new Date(usable.fetchedAt).getTime() < CACHE_HOURS * 60 * 60 * 1000) return usable;

	const fresh = await fetchContributions(username, { token: process.env.GITHUB_TOKEN });
	if (!fresh) return usable;
	await mkdir(dirname(CACHE_FILE), { recursive: true });
	await writeFile(CACHE_FILE, JSON.stringify(fresh));
	return fresh;
}
