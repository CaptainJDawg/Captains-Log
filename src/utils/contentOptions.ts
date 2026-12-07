// Fixed choices for portfolio content, shared by the content rules (src/content.config.ts)
// and the `npm run new` command, so both always offer the same options.

export const ACTIVITY_KINDS = [
	'library-skills',
	'assignment-toolkit',
	'workshop',
	'certification',
	'project',
	'team',
] as const;

// Suggestions only: a resource's type can be any text.
export const RESOURCE_TYPES = ['Book', 'Course', 'Website', 'Podcast', 'Video', 'Tool'] as const;
