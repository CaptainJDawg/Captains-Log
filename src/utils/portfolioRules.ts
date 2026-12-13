// Count rules from the Careers Lab portfolio brief. Pages call
// assertPortfolioRules() so a broken rule fails the build with a clear message.

export type PortfolioCounts = {
	talks: number;
	goals: number;
	resources: number;
	activityKinds: string[];
};

// How many entries the brief allows. Also used by `npm run new` to warn before a limit is crossed.
export const LIMITS = {
	talks: { min: 4 },
	goals: { min: 3, max: 5 },
	resources: { min: 5, max: 10 },
} as const;

// UL runs the Assignment Toolkit inside the Library Skills Programme, so one activity covers both.
export const REQUIRED_ACTIVITY_KINDS = ['library-skills'] as const;

export function checkPortfolioRules({ talks, goals, resources, activityKinds }: PortfolioCounts): string[] {
	const problems: string[] = [];
	if (talks < LIMITS.talks.min) {
		problems.push(`Section 3 needs at least ${LIMITS.talks.min} talks/events in src/content/talks/ (found ${talks}).`);
	}
	if (goals < LIMITS.goals.min || goals > LIMITS.goals.max) {
		problems.push(`Section 7 needs ${LIMITS.goals.min}-${LIMITS.goals.max} goals in src/content/goals/ (found ${goals}).`);
	}
	if (resources < LIMITS.resources.min || resources > LIMITS.resources.max) {
		problems.push(`Section 7 needs ${LIMITS.resources.min}-${LIMITS.resources.max} resources in src/content/resources/ (found ${resources}).`);
	}
	for (const kind of REQUIRED_ACTIVITY_KINDS) {
		if (!activityKinds.includes(kind)) {
			problems.push(`Section 6 needs an activity with kind: '${kind}' in src/content/activities/.`);
		}
	}
	return problems;
}

export function assertPortfolioRules(counts: PortfolioCounts): void {
	const problems = checkPortfolioRules(counts);
	if (problems.length > 0) {
		throw new Error(`Portfolio rules not met:\n- ${problems.join('\n- ')}`);
	}
}
