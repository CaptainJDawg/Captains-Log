// @ts-check

import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // GitHub Pages serves this repo from https://captainjdawg.github.io/Captains-Log/
  site: 'https://captainjdawg.github.io',
  base: '/Captains-Log',
  integrations: [sitemap()],

  // Two typefaces, both under the SIL Open Font License (licences in src/assets/fonts/):
  // IM Fell English, a revival of 17th-century type like the lettering on old sea charts, for headings;
  // Alegreya Sans, a warm, readable humanist sans, for body text.
  fonts: [
		{
			provider: fontProviders.local(),
			name: 'IM Fell English',
			cssVariable: '--font-fell',
			fallbacks: ['Georgia', 'serif'],
			options: {
				variants: [
					{ src: ['./src/assets/fonts/im-fell-english-latin-400-normal.woff2'], weight: 400, style: 'normal', display: 'swap' },
					{ src: ['./src/assets/fonts/im-fell-english-latin-400-italic.woff2'], weight: 400, style: 'italic', display: 'swap' },
				],
			},
		},
		{
			provider: fontProviders.local(),
			name: 'Alegreya Sans',
			cssVariable: '--font-alegreya',
			fallbacks: ['sans-serif'],
			options: {
				variants: [
					{ src: ['./src/assets/fonts/alegreya-sans-latin-400-normal.woff2'], weight: 400, style: 'normal', display: 'swap' },
					{ src: ['./src/assets/fonts/alegreya-sans-latin-400-italic.woff2'], weight: 400, style: 'italic', display: 'swap' },
					{ src: ['./src/assets/fonts/alegreya-sans-latin-700-normal.woff2'], weight: 700, style: 'normal', display: 'swap' },
				],
			},
		},
	],
});