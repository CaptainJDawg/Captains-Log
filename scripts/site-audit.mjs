// `npm run audit:site` (run `npm run build` first): serves dist/ under the base path, crawls every
// internal link from the homepage, reports broken links, runs an axe accessibility scan (WCAG 2.1 AA)
// on each page and saves screenshots at 1280px and 390px to audit-screenshots/.
// Exits with code 1 if anything fails.
import { existsSync, mkdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { preview } from 'astro';
import { chromium } from 'playwright';
import config from '../astro.config.mjs';

if (!existsSync('dist/index.html')) {
	console.error('No build found. Run `npm run build` first.');
	process.exit(1);
}

const port = 4399;
const base = `${(config.base ?? '/').replace(/\/$/, '')}/`;
const origin = `http://localhost:${port}`;
const shotsDir = 'audit-screenshots';
mkdirSync(shotsDir, { recursive: true });

const server = await preview({ root: process.cwd(), server: { port }, logLevel: 'error' });
const browser = await chromium.launch();
const failures = [];

try {
	const context = await browser.newContext();
	const page = await context.newPage();
	const seen = new Set();
	const queue = [new URL(base, origin).href];

	while (queue.length > 0) {
		const url = queue.shift();
		if (seen.has(url)) continue;
		seen.add(url);

		const response = await page.goto(url, { waitUntil: 'networkidle' });
		const path = url.replace(origin, '');
		if (!response || response.status() >= 400) {
			failures.push(`${response?.status() ?? 'no response'}  ${path}`);
			continue;
		}

		const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
		for (const violation of violations) {
			failures.push(`axe ${violation.impact}: ${violation.id} (${violation.nodes.length}x) on ${path}. ${violation.help}`);
		}
		console.log(`${violations.length ? '✗' : '✓'} ${path}`);

		for (const href of await page.$$eval('a[href]', (links) => links.map((link) => link.href))) {
			const link = new URL(href);
			link.hash = '';
			// Treat /page and /page/ as the same page.
			if (link.pathname !== base) link.pathname = link.pathname.replace(/\/$/, '');
			if (link.origin === origin && link.pathname.startsWith(base) && !/\.(pdf|xml|ico|svg)$/.test(link.pathname)) {
				queue.push(link.href);
			}
		}
	}

	// A made-up address should get the custom 404 page, with a 404 status, and pass the same checks.
	const missing = new URL(`${base}no-such-page`, origin).href;
	const missingResponse = await page.goto(missing, { waitUntil: 'networkidle' });
	if (missingResponse?.status() !== 404 || !(await page.title()).startsWith('Off the charts')) {
		failures.push(`custom 404 page not served for ${missing.replace(origin, '')} (status ${missingResponse?.status()})`);
	} else {
		const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
		for (const violation of violations) failures.push(`axe ${violation.impact}: ${violation.id} on the 404 page. ${violation.help}`);
		console.log(`${violations.length ? '✗' : '✓'} 404 page`);
	}

	// Screenshots of the main pages for a visual check.
	const pages = ['', 'learn-more', 'portfolio', 'projects', 'bookshelf', 'portfolio-print', '404'];
	for (const [width, label] of [[1280, 'desktop'], [390, 'mobile']]) {
		const shot = await browser.newPage({ viewport: { width, height: 900 } });
		for (const name of pages) {
			await shot.goto(new URL(base + name, origin).href, { waitUntil: 'networkidle' });
			await shot.screenshot({ path: `${shotsDir}/${name || 'home'}-${label}.png`, fullPage: true });
		}
		await shot.close();
	}

	console.log(`\nChecked ${seen.size} pages. Screenshots saved to ${shotsDir}/.`);
	if (failures.length) {
		console.log(`\n${failures.length} problem(s):`);
		for (const failure of failures) console.log(`  ✗ ${failure}`);
	} else {
		console.log('No broken links or accessibility violations found. ✓');
	}
} finally {
	await browser.close();
	await server.stop();
}

process.exitCode = failures.length ? 1 : 0;
