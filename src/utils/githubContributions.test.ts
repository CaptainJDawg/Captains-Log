import { describe, expect, it } from 'vitest';
import { fetchContributions, monthlyTotals, toCalendar } from './githubContributions';

const day = (date: string, weekday: number, contributionCount: number, contributionLevel = contributionCount ? 'FIRST_QUARTILE' : 'NONE') => ({
	date,
	weekday,
	contributionCount,
	contributionLevel,
});

// A year starting on a Monday and ending on a Tuesday: both end weeks are partial, as GitHub sends them.
const calendar = {
	totalContributions: 9,
	weeks: [
		{ contributionDays: [day('2025-12-01', 1, 2), day('2025-12-02', 2, 0), day('2025-12-03', 3, 0), day('2025-12-04', 4, 0), day('2025-12-05', 5, 0), day('2025-12-06', 6, 0)] },
		{ contributionDays: [day('2026-12-06', 0, 0), day('2026-12-07', 1, 7, 'FOURTH_QUARTILE')] },
	],
};

describe('toCalendar', () => {
	const weeks = toCalendar(calendar);

	it('places each day under its weekday so every column has 7 slots', () => {
		expect(weeks.every((week) => week.length === 7)).toBe(true);
		expect(weeks[0].map((d) => d.inRange)).toEqual([false, true, true, true, true, true, true]);
		expect(weeks[1].map((d) => d.inRange)).toEqual([true, true, false, false, false, false, false]);
	});

	it("uses GitHub's own shades", () => {
		expect(weeks[0][1]).toEqual({ date: '2025-12-01', count: 2, level: 1, inRange: true });
		expect(weeks[1][1].level).toBe(4);
		expect(weeks[1][0].level).toBe(0);
	});

	it('totals each month for the table view', () => {
		expect(monthlyTotals(weeks)).toEqual([
			{ month: '2025-12', count: 2 },
			{ month: '2026-12', count: 7 },
		]);
	});
});

describe('fetchContributions', () => {
	const now = new Date('2026-12-07T12:00:00Z');
	const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

	it("returns GitHub's total and calendar, sending the token", async () => {
		let sent: RequestInit | undefined;
		const fake = (async (_url: string, init?: RequestInit) => {
			sent = init;
			return json({ data: { user: { contributionsCollection: { contributionCalendar: calendar } } } });
		}) as typeof fetch;

		const result = await fetchContributions('octo', { fetchFn: fake, now, token: 't' });
		expect(result).toMatchObject({ username: 'octo', total: 9, fetchedAt: now.toISOString() });
		expect(result?.weeks).toHaveLength(2);
		expect(sent?.method).toBe('POST');
		expect(new Headers(sent?.headers).get('Authorization')).toBe('Bearer t');
		expect(JSON.parse(String(sent?.body)).variables).toEqual({ login: 'octo' });
	});

	it('returns null instead of throwing when it cannot get the calendar', async () => {
		const answer = (body: unknown, status?: number) => (async () => json(body, status)) as typeof fetch;
		expect(await fetchContributions('octo', { now })).toBeNull(); // no token
		expect(await fetchContributions('octo', { fetchFn: answer({}, 401), now, token: 't' })).toBeNull();
		expect(await fetchContributions('octo', { fetchFn: answer({ data: { user: null }, errors: [{}] }), now, token: 't' })).toBeNull();
		expect(await fetchContributions('octo', { fetchFn: (async () => Promise.reject(new Error('offline'))) as typeof fetch, now, token: 't' })).toBeNull();
	});
});
