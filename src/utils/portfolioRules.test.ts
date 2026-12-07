import { describe, expect, it } from 'vitest';
import { assertPortfolioRules, checkPortfolioRules } from './portfolioRules';

const valid = { talks: 4, goals: 3, resources: 5, activityKinds: ['library-skills', 'assignment-toolkit'] };

describe('checkPortfolioRules', () => {
	it('accepts content that meets the brief', () => {
		expect(checkPortfolioRules(valid)).toEqual([]);
		expect(checkPortfolioRules({ ...valid, goals: 5, resources: 10 })).toEqual([]);
	});

	it('needs at least 4 talks', () => {
		expect(checkPortfolioRules({ ...valid, talks: 3 })).toEqual([
			'Section 3 needs at least 4 talks/events in src/content/talks/ (found 3).',
		]);
	});

	it('needs 3-5 goals', () => {
		expect(checkPortfolioRules({ ...valid, goals: 2 })).toHaveLength(1);
		expect(checkPortfolioRules({ ...valid, goals: 6 })).toHaveLength(1);
	});

	it('needs 5-10 resources', () => {
		expect(checkPortfolioRules({ ...valid, resources: 4 })).toHaveLength(1);
		expect(checkPortfolioRules({ ...valid, resources: 11 })).toHaveLength(1);
	});

	it('needs both Library Skills and Assignment Toolkit activities', () => {
		expect(checkPortfolioRules({ ...valid, activityKinds: ['library-skills', 'workshop'] })).toEqual([
			"Section 6 needs an activity with kind: 'assignment-toolkit' in src/content/activities/.",
		]);
	});
});

describe('assertPortfolioRules', () => {
	it('throws listing every problem', () => {
		expect(() => assertPortfolioRules({ talks: 0, goals: 0, resources: 0, activityKinds: [] })).toThrow(
			/Portfolio rules not met:[\s\S]*talks[\s\S]*goals[\s\S]*resources[\s\S]*library-skills[\s\S]*assignment-toolkit/,
		);
	});

	it('does not throw for valid content', () => {
		expect(() => assertPortfolioRules(valid)).not.toThrow();
	});
});
