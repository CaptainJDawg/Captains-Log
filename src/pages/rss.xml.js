import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { SITE_DESCRIPTION, SITE_TITLE } from '../consts';
import { withBase } from '../utils/url';

// Book reviews, newest first.
export async function GET(context) {
	const reviews = (await getCollection('books')).sort(
		(first, second) => second.data.reviewDate.getTime() - first.data.reviewDate.getTime(),
	);
	return rss({
		title: SITE_TITLE,
		description: SITE_DESCRIPTION,
		site: context.site,
		items: reviews.map((review) => ({
			title: review.data.title,
			pubDate: review.data.reviewDate,
			description: review.data.verdict,
			link: withBase(`/reviews/${review.id}/`),
		})),
	});
}
