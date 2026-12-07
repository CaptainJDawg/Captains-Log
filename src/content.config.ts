import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const books = defineCollection({
	loader: glob({ base: './src/content/books', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			author: z.string(),
			genre: z.enum(['Fiction', 'Non-Fiction', 'Fantasy']),
			isbn: z.string().optional(),
			cover: image().optional(),
			rating: z.number().min(0).max(5),
			readScore: z.enum(['Skip', 'If you have time', 'Worth Reading', 'Must Read']),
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
	schema: z
		.object({
			name: z.string(),
			bio: z.string(),
			email: z.email(),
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

export const collections = { books, authors };
