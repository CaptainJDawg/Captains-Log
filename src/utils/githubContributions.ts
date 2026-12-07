// Builds a GitHub-style contribution graph (commits per day for the past year) at build time.
// Counts commits authored by one account on the default branch of its public, non-fork repositories.
// If GitHub cannot be reached, fetchContributions returns null and the page simply leaves the graph out,
// so an outage or rate limit never breaks the build.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export type Contributions = {
	username: string;
	/** Commits per day, keyed YYYY-MM-DD (UTC). Days with none are left out. */
	days: Record<string, number>;
	repoCount: number;
	fetchedAt: string;
};

export type CalendarDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4; inRange: boolean };
export type CalendarWeek = CalendarDay[];

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** Adds up commits per UTC day from their ISO timestamps. */
export function countByDay(timestamps: string[]): Record<string, number> {
	const days: Record<string, number> = {};
	for (const timestamp of timestamps) {
		const day = isoDay(new Date(timestamp));
		days[day] = (days[day] ?? 0) + 1;
	}
	return days;
}

/**
 * Shade 0 for no commits, then 1-4 by quarters of the busiest day,
 * so the darkest square is always the busiest day in the graph.
 */
export function levelFor(count: number, max: number): CalendarDay['level'] {
	if (count <= 0 || max <= 0) return 0;
	return Math.min(4, Math.ceil((count / max) * 4)) as CalendarDay['level'];
}

/**
 * Columns of 7 days (Sunday to Saturday) covering the 52 weeks up to `end`,
 * like GitHub's graph. Days before the range or after `end` are marked inRange: false.
 */
export function buildCalendar(days: Record<string, number>, end: Date): CalendarWeek[] {
	const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
	const first = new Date(last.getTime() - 364 * DAY_MS);
	const start = new Date(first.getTime() - first.getUTCDay() * DAY_MS); // back to Sunday
	// Shade against the busiest day shown, not against days outside the year.
	const max = Math.max(0, ...Object.entries(days).filter(([date]) => date >= isoDay(first) && date <= isoDay(last)).map(([, n]) => n));
	const weeks: CalendarWeek[] = [];
	for (let day = start; day <= last || day.getUTCDay() !== 0; day = new Date(day.getTime() + DAY_MS)) {
		if (day.getUTCDay() === 0) weeks.push([]);
		const date = isoDay(day);
		const inRange = day >= first && day <= last;
		const count = inRange ? (days[date] ?? 0) : 0;
		weeks.at(-1)!.push({ date, count, level: levelFor(count, max), inRange });
	}
	return weeks;
}

/** Commits per month, oldest first, for the table view. */
export function monthlyTotals(weeks: CalendarWeek[]): { month: string; count: number }[] {
	const totals = new Map<string, number>();
	for (const day of weeks.flat()) {
		if (day.inRange) totals.set(day.date.slice(0, 7), (totals.get(day.date.slice(0, 7)) ?? 0) + day.count);
	}
	return [...totals].map(([month, count]) => ({ month, count }));
}

// ---------- Fetching from GitHub ----------

type Fetch = typeof fetch;
type Repo = { name: string; fork: boolean; pushed_at: string | null };
type Commit = { commit: { author: { date: string } | null } };

/** Follows GitHub's paging (100 per page) until a short page. */
async function getAll<T>(url: string, headers: Record<string, string>, fetchFn: Fetch): Promise<T[] | null> {
	const items: T[] = [];
	for (let page = 1; page <= 10; page++) {
		const response = await fetchFn(`${url}${url.includes('?') ? '&' : '?'}per_page=100&page=${page}`, { headers });
		if (response.status === 409) return []; // an empty repository has no commits
		if (!response.ok) return null;
		const batch = (await response.json()) as T[];
		items.push(...batch);
		if (batch.length < 100) break;
	}
	return items;
}

/** Fetches a year of commits for `username`. Returns null if anything goes wrong. */
export async function fetchContributions(
	username: string,
	{ token, fetchFn = fetch, now = new Date() }: { token?: string; fetchFn?: Fetch; now?: Date } = {},
): Promise<Contributions | null> {
	const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-contribution-graph' };
	if (token) headers.Authorization = `Bearer ${token}`;
	const since = new Date(now.getTime() - 366 * DAY_MS);
	try {
		const repos = await getAll<Repo>(`https://api.github.com/users/${username}/repos?type=owner&sort=pushed`, headers, fetchFn);
		if (!repos) return null;
		// Forks are skipped (their history is mostly other people's), as are repos untouched for a year.
		const active = repos.filter((repo) => !repo.fork && repo.pushed_at && new Date(repo.pushed_at) >= since);
		const timestamps: string[] = [];
		for (const repo of active) {
			const commits = await getAll<Commit>(
				`https://api.github.com/repos/${username}/${repo.name}/commits?author=${username}&since=${since.toISOString()}`,
				headers,
				fetchFn,
			);
			if (!commits) return null;
			timestamps.push(...commits.flatMap((c) => (c.commit.author ? [c.commit.author.date] : [])));
		}
		return { username, days: countByDay(timestamps), repoCount: active.length, fetchedAt: now.toISOString() };
	} catch {
		return null;
	}
}

// ---------- Cache, so repeated local builds don't use up GitHub's hourly limit ----------

const CACHE_FILE = 'node_modules/.cache/github-contributions.json';
const CACHE_HOURS = 6;

/** Fresh data from GitHub, or a cached copy under 6 hours old. Falls back to an older cache if GitHub fails. */
export async function getContributions(username: string): Promise<Contributions | null> {
	const cached = await readFile(CACHE_FILE, 'utf8')
		.then((text) => JSON.parse(text) as Contributions)
		.catch(() => null);
	const usable = cached?.username === username ? cached : null;
	if (usable && Date.now() - new Date(usable.fetchedAt).getTime() < CACHE_HOURS * 60 * 60 * 1000) return usable;

	const fresh = await fetchContributions(username, { token: process.env.GITHUB_TOKEN });
	if (!fresh) return usable;
	await mkdir(dirname(CACHE_FILE), { recursive: true });
	await writeFile(CACHE_FILE, JSON.stringify(fresh));
	return fresh;
}
