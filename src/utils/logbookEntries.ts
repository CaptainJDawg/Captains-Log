import { getCollection } from 'astro:content';
import { getBookCover } from './googleBooks';
import { type LogbookEntry, sortNewestFirst } from './logbook';
import { withBase } from './url';

// Every book review, newest first, in one shared shape.
export async function getLogbookEntries(): Promise<LogbookEntry[]> {
	const reviews = await getCollection('books');

	const reviewEntries: LogbookEntry[] = await Promise.all(
		reviews.map(async (review) => ({
			kind: 'review' as const,
			id: review.id,
			title: review.data.title,
			author: review.data.author,
			date: review.data.reviewDate,
			href: withBase(`/reviews/${review.id}/`),
			coverUrl: await getBookCover(review.data),
			verdict: review.data.verdict,
			readScore: review.data.readScore,
		})),
	);

	return sortNewestFirst(reviewEntries);
}
