import { defineCollection, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { ACTIVITY_KINDS } from './utils/contentOptions';
import { GENRES, READ_SCORES } from './utils/shelving';

const books = defineCollection({
	loader: glob({ base: './src/content/books', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			author: z.string(),
			genre: z.enum(GENRES),
			// Any tags; each becomes a filter chip on the bookshelf. Suggestions: SUGGESTED_TAGS in src/utils/shelving.ts.
			tags: z.array(z.string().trim().min(1)).default([]),
			isbn: z.string().optional(),
			cover: image().optional(),
			rating: z.number().min(0).max(5),
			readScore: z.enum(READ_SCORES),
			// One short sentence summing up the book, shown in the Logbook and on the review page.
			verdict: z.string().min(1).max(160),
			reviewText: z.string().min(1),
			reviewDate: z.coerce.date(),
			quotes: z.array(z.string()).max(10).optional(),
			favouriteCharacter: z.string().optional(),
		}),
});

const authors = defineCollection({
	loader: glob({ base: './src/content/authors', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z
			.object({
				name: z.string(),
				bio: z.string(),
				// One line under your name on the homepage, e.g. 'Software Development Student'.
				headline: z.string(),
				// Optional: leave it out to keep your email off the public site.
				email: z.email().optional(),
				// Professional photo for the homepage, e.g. ../../assets/profile-photo.jpg
				photo: image().optional(),
				socialLinks: z.array(
					z.object({
						label: z.string(),
						url: z.url(),
					}),
				),
			})
			// The brief requires a clearly visible LinkedIn link, so refuse to build without one.
			.refine((author) => author.socialLinks.some((link) => link.label === 'LinkedIn'), {
				message: 'The author needs a socialLinks entry labelled "LinkedIn" (the portfolio brief requires it).',
				path: ['socialLinks'],
			}),
});

// Evidence images (photos, certificates, screenshots). Alt text is required for accessibility.
const evidenceSchema = (image: SchemaContext['image']) =>
	z
		.array(
			z.object({
				image: image(),
				alt: z.string().min(1, 'Every evidence image needs alt text describing it.'),
				caption: z.string().optional(),
			}),
		)
		.default([]);

// The prose for each graded section, plus the declarations page.
const sections = defineCollection({
	loader: glob({ base: './src/content/sections', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			// Position in the brief (1-7). Declarations have no order.
			order: z.number().int().min(1).max(7).optional(),
			// The brief's word range for this section, checked by `npm run portfolio:check`.
			recommendedWords: z.tuple([z.number().int(), z.number().int()]).optional(),
			// One-line summary shown on the /portfolio hub.
			summary: z.string().optional(),
			// About me only: shown as lists on the homepage.
			skills: z.array(z.string()).default([]),
			careerInterests: z.array(z.string()).default([]),
			evidence: evidenceSchema(image),
		}),
});

const projects = defineCollection({
	loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z
			.object({
				title: z.string(),
				summary: z.string().min(1),
				tech: z.array(z.string()).min(1),
				repoUrl: z.url().optional(),
				liveUrl: z.url().optional(),
				date: z.coerce.date(),
				image: image().optional(),
				imageAlt: z.string().optional(),
				// Featured projects appear on the homepage (2-3 recommended).
				featured: z.boolean().default(false),
			})
			.refine((project) => !project.image || project.imageAlt, {
				message: 'A project with an image needs imageAlt text.',
				path: ['imageAlt'],
			}),
});

// Section 3: one entry per talk or event. The Markdown body is the reflection.
const talks = defineCollection({
	loader: glob({ base: './src/content/talks', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z.object({
			speaker: z.string(),
			event: z.string(),
			date: z.coerce.date(),
			evidence: evidenceSchema(image),
		}),
});

// Section 6: development activities in Situation / Learning / Application / Next step format.
const activities = defineCollection({
	loader: glob({ base: './src/content/activities', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			kind: z.enum(ACTIVITY_KINDS),
			date: z.coerce.date().optional(),
			situation: z.string(),
			learning: z.string(),
			application: z.string(),
			nextStep: z.string(),
			evidence: evidenceSchema(image),
		}),
});

// Section 7: 3-5 goals.
const goals = defineCollection({
	loader: glob({ base: './src/content/goals', pattern: '**/*.md' }),
	schema: z.object({
		title: z.string(),
		why: z.string(),
		actions: z.array(z.string()).min(1),
		targetDate: z.coerce.date(),
	}),
});

// Section 7: 5-10 annotated resources.
const resources = defineCollection({
	loader: glob({ base: './src/content/resources', pattern: '**/*.md' }),
	schema: z.object({
		title: z.string(),
		type: z.string(),
		url: z.url(),
		annotation: z.string(),
	}),
});

export const collections = { books, authors, sections, projects, talks, activities, goals, resources };
