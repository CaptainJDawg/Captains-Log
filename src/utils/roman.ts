/** A whole number from 1 to 3999 in Roman numerals: 4 → "IV", 14 → "XIV". */
export function roman(n: number): string {
	if (!Number.isInteger(n) || n < 1 || n > 3999) throw new RangeError(`No Roman numeral for ${n}`);
	const letters: [number, string][] = [
		[1000, 'M'],
		[900, 'CM'],
		[500, 'D'],
		[400, 'CD'],
		[100, 'C'],
		[90, 'XC'],
		[50, 'L'],
		[40, 'XL'],
		[10, 'X'],
		[9, 'IX'],
		[5, 'V'],
		[4, 'IV'],
		[1, 'I'],
	];
	let out = '';
	let left = n;
	for (const [value, symbol] of letters) {
		while (left >= value) {
			out += symbol;
			left -= value;
		}
	}
	return out;
}
