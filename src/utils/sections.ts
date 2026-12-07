// The portfolio sections in the brief's order, with their routes.
export const SECTION_ROUTES = [
	{ id: 'about-me', href: '/' },
	{ id: 'learn-more', href: '/learn-more' },
	{ id: 'learned-from-others', href: '/learned-from-others' },
	{ id: 'professional-industry', href: '/professional-industry' },
	{ id: 'beyond-the-classroom', href: '/beyond-the-classroom' },
	{ id: 'development', href: '/development' },
	{ id: 'next', href: '/next' },
] as const;

export type SectionId = (typeof SECTION_ROUTES)[number]['id'];

// Sections 3-7 are read in sequence from the /portfolio hub.
export const SEQUENCE_IDS: SectionId[] = [
	'learned-from-others',
	'professional-industry',
	'beyond-the-classroom',
	'development',
	'next',
];

export function inSequence(id: string): boolean {
	return (SEQUENCE_IDS as string[]).includes(id);
}

// The route for a section, e.g. 'next' -> '/next'. Throws for an unknown id.
export function sectionHref(id: string): string {
	const route = SECTION_ROUTES.find((candidate) => candidate.id === id);
	if (!route) throw new Error(`No route for section '${id}'. Add it to SECTION_ROUTES in src/utils/sections.ts.`);
	return route.href;
}

// The sections before and after `id` in the 3-7 sequence, if any.
export function neighbours(id: string): { previous?: SectionId; next?: SectionId } {
	if (!inSequence(id)) return {};
	const index = SEQUENCE_IDS.indexOf(id as SectionId);
	return { previous: SEQUENCE_IDS[index - 1], next: SEQUENCE_IDS[index + 1] };
}
