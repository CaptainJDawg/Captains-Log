import { READ_SCORES, type ReadScore } from './shelving';

// e.g. ['10 books logged', '7 Must Read', '3 Worth Reading'], skipping scores nobody has been given.
export function summariseLog(readScores: ReadScore[]): string[] {
	const total = readScores.length;
	const scoreCounts = READ_SCORES.map((score) => ({
		score,
		count: readScores.filter((readScore) => readScore === score).length,
	})).filter(({ count }) => count > 0);

	return [
		`${total} ${total === 1 ? 'book' : 'books'} logged`,
		...scoreCounts.map(({ score, count }) => `${count} ${score}`),
	];
}
