import { describe, expect, it } from 'vitest';
import { buildCalendar, countByDay, fetchContributions, levelFor, monthlyTotals } from './githubContributions';

describe('countByDay', () => {
	it('adds up commits per UTC day', () => {
		expect(countByDay(['2026-12-01T09:00:00Z', '2026-12-01T23:30:00Z', '2026-12-02T00:10:00Z'])).toEqual({
			'2026-12-01': 2,
			'2026-12-02': 1,
		});
	});
});

describe('levelFor', () => {
	it('shades by quarters of the busiest day', () => {
		expect([0, 1, 2, 3, 4, 5, 8].map((n) => levelFor(n, 8))).toEqual([0, 1, 1, 2, 2, 3, 4]);
		expect(levelFor(3, 0)).toBe(0);
	});
});

describe('buildCalendar', () => {
	const end = new Date('2026-12-07T15:00:00Z'); // a Monday
	const weeks = buildCalendar({ '2026-12-07': 4, '2026-12-01': 2, '2025-01-01': 9 }, end);

	it('makes full Sunday-to-Saturday columns covering a year', () => {
		expect(weeks.every((week) => week.length === 7)).toBe(true);
		expect(weeks[0][0].date).toBe('2025-12-07'); // the Sunday the year starts on
		expect(weeks.flat().filter((day) => day.inRange)).toHaveLength(365);
		expect(weeks.at(-1)!.map((day) => day.inRange)).toEqual([true, true, false, false, false, false, false]);
	});

	it('ignores commits older than the year and shades the busiest day darkest', () => {
		const counted = weeks.flat().filter((day) => day.count > 0);
		expect(counted.map((day) => [day.date, day.count, day.level])).toEqual([
			['2026-12-01', 2, 2], // half the busiest day: shade 2 of 4
			['2026-12-07', 4, 4],
		]);
	});

	it('totals each month for the table view', () => {
		const totals = monthlyTotals(weeks);
		expect(totals[0].month).toBe('2025-12');
		expect(totals.at(-1)).toEqual({ month: '2026-12', count: 6 });
	});
});

describe('fetchContributions', () => {
	const now = new Date('2026-12-07T12:00:00Z');
	const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
	const commit = (date: string) => ({ commit: { author: { date } } });

	it('counts commits across active, non-fork repositories, following pages', async () => {
		const requested: string[] = [];
		const page100 = Array.from({ length: 100 }, () => commit('2026-11-01T10:00:00Z'));
		const fake = (async (url: string) => {
			requested.push(url);
			if (url.includes('/users/')) {
				return json([
					{ name: 'site', fork: false, pushed_at: '2026-12-01T00:00:00Z' },
					{ name: 'empty', fork: false, pushed_at: '2026-11-01T00:00:00Z' },
					{ name: 'forked', fork: true, pushed_at: '2026-12-01T00:00:00Z' },
					{ name: 'ancient', fork: false, pushed_at: '2020-01-01T00:00:00Z' },
				]);
			}
			if (url.includes('/empty/')) return json({ message: 'Git Repository is empty.' }, 409);
			if (/[?&]page=1$/.test(url)) return json(page100); // careful: 'per_page=100' also contains 'page=1'
			return json([commit('2026-12-05T10:00:00Z')]);
		}) as typeof fetch;

		const result = await fetchContributions('octo', { fetchFn: fake, now, token: 't' });
		expect(result).toMatchObject({ username: 'octo', repoCount: 2, days: { '2026-11-01': 100, '2026-12-05': 1 } });
		expect(requested.some((url) => url.includes('forked') || url.includes('ancient'))).toBe(false);
		expect(requested.find((url) => url.includes('/site/'))).toContain('author=octo');
	});

	it('returns null instead of throwing when GitHub fails', async () => {
		expect(await fetchContributions('octo', { fetchFn: (async () => json({}, 403)) as typeof fetch, now })).toBeNull();
		expect(await fetchContributions('octo', { fetchFn: (async () => Promise.reject(new Error('offline'))) as typeof fetch, now })).toBeNull();
	});
});
