// Prefixes an internal path with the site's base path (e.g. `/Captains-Log`).
// Astro does not add `base` to hard-coded hrefs, so every internal link and
// `/public` asset should go through this helper.
export function withBase(path: string, base: string = import.meta.env.BASE_URL): string {
	const trimmedBase = base.replace(/\/+$/, '');
	const normalisedPath = path.startsWith('/') ? path : `/${path}`;
	return `${trimmedBase}${normalisedPath}`;
}
