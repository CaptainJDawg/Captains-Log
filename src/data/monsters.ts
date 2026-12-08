// Every sea monster (and ship) on the site, cut from 16th-century maps and books. All are public domain;
// full citations are in the Declarations section (src/content/sections/declarations.md).
// Each page names the one it shows, so no two pages repeat the same creature.
import type { ImageMetadata } from 'astro';
import cartaMarinaLobster from '../assets/monsters/carta-marina-lobster.webp';
import cartaMarinaManedFish from '../assets/monsters/carta-marina-maned-fish.webp';
import cartaMarinaSerpent from '../assets/monsters/carta-marina-serpent.webp';
import cartaMarinaSpoutingWhales from '../assets/monsters/carta-marina-spouting-whales.webp';
import cartaMarinaStripedWhale from '../assets/monsters/carta-marina-striped-whale.webp';
import cartaMarinaWhale from '../assets/monsters/carta-marina-whale.webp';
import gesnerWhale from '../assets/monsters/gesner-whale.webp';
import munsterDragonFish from '../assets/monsters/munster-dragon-fish.webp';
import munsterSeaPig from '../assets/monsters/munster-sea-pig.webp';
import munsterSerpent from '../assets/monsters/munster-serpent.webp';
import munsterShip from '../assets/monsters/munster-ship.webp';
import munsterWhale from '../assets/monsters/munster-whale.webp';
import orteliusHornedWhale from '../assets/monsters/ortelius-horned-whale.webp';
import orteliusRay from '../assets/monsters/ortelius-ray.webp';
import orteliusSeaHorse from '../assets/monsters/ortelius-sea-horse.webp';
import orteliusToothedWhale from '../assets/monsters/ortelius-toothed-whale.webp';
import orteliusWhale from '../assets/monsters/ortelius-whale.webp';

export type SeaMonster = {
	src: ImageMetadata;
	alt: string;
	credit: string;
	/** Widest it is shown, in CSS pixels: about its real size, so small scans don't turn blurry. */
	width: number;
};

const CARTA_MARINA = 'Olaus Magnus, Carta Marina, 1539';
const MUNSTER = 'Sebastian Münster, Cosmographia, c. 1550';
const ORTELIUS = 'Abraham Ortelius, Islandia, 1590';

export const monsters = {
	// Homepage
	munsterSerpent: { src: munsterSerpent, width: 760, credit: MUNSTER, alt: 'A great scaly sea serpent with a snarling, tusked head, swimming through engraved waves' },
	cartaMarinaSerpent: { src: cartaMarinaSerpent, width: 340, credit: CARTA_MARINA, alt: 'A torn scrap of an old map: a huge red sea serpent coiled round a sailing ship, seizing a sailor from the deck' },
	orteliusWhale: { src: orteliusWhale, width: 380, credit: ORTELIUS, alt: 'A torn scrap of an old map: a boar-headed whale with tusks, spouting two jets of water' },
	gesnerWhale: { src: gesnerWhale, width: 620, credit: 'Conrad Gessner, Icones animalium, 1560', alt: 'A woodcut whale-monster with a spout and a spiny back, suckling two calves beneath it' },
	// The other pages
	cartaMarinaLobster: { src: cartaMarinaLobster, width: 200, credit: 'Olaus Magnus, Carta Marina (Lafreri edition, 1572)', alt: 'A torn scrap of an old map: a giant lobster rising from the sea, holding a swimmer up in one claw' },
	orteliusSeaHorse: { src: orteliusSeaHorse, width: 260, credit: ORTELIUS, alt: 'A torn scrap of an old map: a sea horse with a shaggy mane, a horse’s front legs and a scaly, coiling fish tail' },
	munsterWhale: { src: munsterWhale, width: 230, credit: MUNSTER, alt: 'A woodcut whale-monster with fangs and long ears, rearing out of the waves with a great plume of water spouting above it' },
	munsterDragonFish: { src: munsterDragonFish, width: 300, credit: MUNSTER, alt: 'A woodcut monster with webbed, bat-like fins and a whiskered head with a horn and a spiky mane' },
	orteliusToothedWhale: { src: orteliusToothedWhale, width: 360, credit: ORTELIUS, alt: 'A torn scrap of an old map: a long, pale green whale with a hooked jaw full of teeth' },
	munsterShip: { src: munsterShip, width: 240, credit: MUNSTER, alt: 'A woodcut sailing ship crowded with sailors, its sail furled, riding the waves' },
	cartaMarinaWhale: { src: cartaMarinaWhale, width: 300, credit: CARTA_MARINA, alt: 'A torn scrap of an old map: a huge whale rising out of the sea and swallowing a ship, its masts snapping' },
	cartaMarinaStripedWhale: { src: cartaMarinaStripedWhale, width: 260, credit: CARTA_MARINA, alt: 'A torn scrap of an old map: a green-and-yellow striped whale with a tusked snout' },
	cartaMarinaManedFish: { src: cartaMarinaManedFish, width: 240, credit: CARTA_MARINA, alt: 'A torn scrap of an old map: a pink fish-monster with a human-like face ringed by a mane of green spines' },
	cartaMarinaSpoutingWhales: { src: cartaMarinaSpoutingWhales, width: 200, credit: CARTA_MARINA, alt: 'A torn scrap of an old map: two horned whales spouting jets of water, beside barrels thrown overboard' },
	orteliusRay: { src: orteliusRay, width: 320, credit: ORTELIUS, alt: 'A torn scrap of an old map: a ray-like monster with a great bristling fan of a fin and a curling tail' },
	orteliusHornedWhale: { src: orteliusHornedWhale, width: 340, credit: ORTELIUS, alt: 'A torn scrap of an old map: a whale-monster with a shaggy mane, a long curved horn and a hooked beak' },
	munsterSeaPig: { src: munsterSeaPig, width: 220, credit: MUNSTER, alt: 'A woodcut sea pig: a monster with a boar’s head and tusk and a tall pointed fin on its back' },
} satisfies Record<string, SeaMonster>;

export type MonsterName = keyof typeof monsters;

/** Which creature each portfolio section shows, by section id. */
export const sectionMonsters: Record<string, MonsterName> = {
	'learn-more': 'orteliusSeaHorse',
	'learned-from-others': 'munsterWhale',
	'professional-industry': 'cartaMarinaWhale',
	'beyond-the-classroom': 'munsterDragonFish',
	development: 'orteliusToothedWhale',
	next: 'munsterShip',
	declarations: 'cartaMarinaSpoutingWhales',
};
