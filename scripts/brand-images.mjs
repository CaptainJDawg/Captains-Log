// Makes the site's brand images from your profile:
//   public/favicon.svg, public/favicon.ico, public/apple-touch-icon.png  (the "JM" tab icon)
//   src/assets/og-card.png  (the preview card shown when a page is shared on LinkedIn etc.)
// Run again after changing your name or headline: npm run brand:images
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const profile = await readFile('src/content/authors/jonathan-murphy.md', 'utf8');
const field = (key) => profile.match(new RegExp(`^${key}:\\s*['"]?(.*?)['"]?\\s*$`, 'm'))?.[1] ?? '';
const name = field('name');
const headline = field('headline');
const initials = name
	.split(/\s+/)
	.map((word) => word[0])
	.join('')
	.slice(0, 2)
	.toUpperCase();
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Same colours as the design tokens in src/styles/global.css.
const brand = '#2b1a12';
const brandText = '#e9d8b4';
const gold = '#bd8a35';
const eyebrow = '#d9b26a';

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
	<rect width="64" height="64" rx="12" fill="${brand}"/>
	<rect x="4" y="4" width="56" height="56" rx="9" fill="none" stroke="${gold}" stroke-width="2"/>
	<text x="32" y="43" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="29" font-weight="700" letter-spacing="-1" fill="${brandText}">${initials}</text>
</svg>
`;
await writeFile('public/favicon.svg', favicon);

// Fonts are embedded as data URLs: a page made with setContent cannot load local files.
const fontUrl = async (file) => `data:font/woff;base64,${(await readFile(`src/assets/fonts/${file}`)).toString('base64')}`;
const card = `<!doctype html><html><head><style>
	@font-face { font-family: Atkinson; src: url(${await fontUrl('atkinson-regular.woff')}); }
	@font-face { font-family: Atkinson; font-weight: 700; src: url(${await fontUrl('atkinson-bold.woff')}); }
	body { margin: 0; }
	.card { box-sizing: border-box; width: 1200px; height: 630px; padding: 80px 90px; display: flex; flex-direction: column; justify-content: center;
		background: radial-gradient(circle at 85% 20%, #4a2d1d, ${brand} 60%); border-bottom: 14px solid ${gold}; color: ${brandText}; font-family: Atkinson, sans-serif; }
	.eyebrow { margin: 0 0 28px; color: ${eyebrow}; font-size: 30px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; }
	h1 { margin: 0 0 24px; color: #fff8ea; font-family: Georgia, 'Times New Roman', serif; font-size: 104px; line-height: 1.05; }
	.rule { width: 140px; height: 5px; margin-bottom: 30px; background: ${gold}; }
	.headline { margin: 0; font-size: 42px; }
	.mark { position: absolute; top: 70px; right: 80px; }
</style></head><body><div class="card">
	<p class="eyebrow">Professional portfolio</p>
	<h1>${escape(name)}</h1>
	<div class="rule"></div>
	<p class="headline">${escape(headline)}</p>
	<img class="mark" src="data:image/svg+xml,${encodeURIComponent(favicon)}" width="120" height="120" alt="">
</div></body></html>`;

const browser = await chromium.launch();
try {
	const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
	await page.setContent(card, { waitUntil: 'networkidle' });
	await page.screenshot({ path: 'src/assets/og-card.png' });

	const png = async (size) => {
		await page.setViewportSize({ width: size, height: size });
		await page.setContent(`<body style="margin:0">${favicon.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>`);
		return page.screenshot({ omitBackground: true });
	};
	await writeFile('public/apple-touch-icon.png', await png(180));

	// An .ico file is a small header followed by PNG images at each size.
	const sizes = [16, 32, 48];
	const images = [];
	for (const size of sizes) images.push(await png(size));
	const header = Buffer.alloc(6 + 16 * sizes.length);
	header.writeUInt16LE(1, 2); // type: icon
	header.writeUInt16LE(sizes.length, 4);
	let offset = header.length;
	sizes.forEach((size, i) => {
		const entry = 6 + 16 * i;
		header.writeUInt8(size, entry);
		header.writeUInt8(size, entry + 1);
		header.writeUInt16LE(1, entry + 4); // colour planes
		header.writeUInt16LE(32, entry + 6); // bits per pixel
		header.writeUInt32LE(images[i].length, entry + 8);
		header.writeUInt32LE(offset, entry + 12);
		offset += images[i].length;
	});
	await writeFile('public/favicon.ico', Buffer.concat([header, ...images]));
} finally {
	await browser.close();
}

console.log(`Brand images made for ${name} (${initials}).`);
