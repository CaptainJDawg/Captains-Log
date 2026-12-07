import { getCollection, getEntry } from 'astro:content';
import { assertPortfolioRules } from './portfolioRules';

export async function getSection(id: string) {
	const section = await getEntry('sections', id);
	if (!section) {
		throw new Error(`Missing src/content/sections/${id}.md`);
	}
	return section;
}

// Loads every portfolio collection, checks the brief's count rules, and sorts each list.
export async function getPortfolioContent() {
	const [talks, activities, goals, resources] = await Promise.all([
		getCollection('talks'),
		getCollection('activities'),
		getCollection('goals'),
		getCollection('resources'),
	]);

	assertPortfolioRules({
		talks: talks.length,
		goals: goals.length,
		resources: resources.length,
		activityKinds: activities.map((activity) => activity.data.kind),
	});

	return {
		talks: talks.sort((a, b) => a.data.date.getTime() - b.data.date.getTime()),
		activities: activities.sort((a, b) => a.id.localeCompare(b.id)),
		goals: goals.sort((a, b) => a.data.targetDate.getTime() - b.data.targetDate.getTime()),
		resources: resources.sort((a, b) => a.id.localeCompare(b.id)),
	};
}

export async function getProjects() {
	return (await getCollection('projects')).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}
