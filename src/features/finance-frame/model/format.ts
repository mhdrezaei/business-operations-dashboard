const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** Formats a number with Persian digits and separators. */
export function fa(n: unknown): string {
	return Number(n).toLocaleString("fa-IR");
}

/** Converts Persian digits in a string to ASCII digits. */
export function faDigits(s: string): string {
	return String(s).replace(/[۰۱۲۳۴۵۶۷۸۹]/g, d => String(PERSIAN_DIGITS.indexOf(d)));
}

/** Reads the leading number of a Persian text such as "۲۴۸.۳ میلیارد" → 248.3. */
export function numOf(s: string): number {
	return Number.parseFloat(faDigits(s)) || 0;
}

/** Converts ASCII digits in a string to Persian digits. */
export function toFaDigits(s: string): string {
	return String(s).replace(/\d/g, d => PERSIAN_DIGITS[Number(d)]);
}
