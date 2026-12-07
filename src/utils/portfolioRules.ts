// Count rules from the Careers Lab portfolio brief. Pages call
// assertPortfolioRules() so a broken rule fails the build with a clear message.

export type PortfolioCounts = {
	talks: number;
	goals: number;
	resources: number;
	activityKinds: string[];
};

export const REQUIRED_ACTIVITY_KINDS = ['library-skills', 'assignment-toolkit'] as const;

export function checkPortfolioRules({ talks, goals, resources, activityKinds }: PortfolioCounts): string[] {
	const problems: string[] = [];
	if (talks < 4) {
		problems.push(`Section 3 needs at least 4 talks/events in src/content/talks/ (found ${talks}).`);
	}
	if (goals < 3 || goals > 5) {
		problems.push(`Section 7 needs 3-5 goals in src/content/goals/ (found ${goals}).`);
	}
	if (resources < 5 || resources > 10) {
		problems.push(`Section 7 needs 5-10 resources in src/content/resources/ (found ${resources}).`);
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
