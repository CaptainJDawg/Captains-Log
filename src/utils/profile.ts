import { getEntry } from 'astro:content';

// The single source of profile details for the header, footer and homepage.
export async function getProfile() {
	const author = await getEntry('authors', 'jonathan-murphy');
	if (!author) {
		throw new Error('Missing src/content/authors/jonathan-murphy.md, which holds the profile details.');
	}
	const findLink = (label: string) => author.data.socialLinks.find((link) => link.label === label)?.url;
	return {
		name: author.data.name,
		bio: author.data.bio,
		headline: author.data.headline,
		email: author.data.email,
		photo: author.data.photo,
		// The schema guarantees a LinkedIn link exists.
		linkedin: findLink('LinkedIn') as string,
		github: findLink('GitHub'),
	};
}
