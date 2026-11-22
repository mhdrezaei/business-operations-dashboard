import { useEffect, useState } from "react";

import { faDigits, toFaDigits } from "../model/format";

// شمارش نرم از صفر تا مقدار هدف؛ با هر تغییر هدف دوباره از صفر.
function useCountUp(target: number, durationMs = 900): number {
	const end = Number.isFinite(target) ? target : 0;
	const [value, setValue] = useState(0);
	useEffect(() => {
		const start = performance.now();
		let frame = requestAnimationFrame(function tick(now) {
			const t = Math.min(1, (now - start) / durationMs);
			setValue(end * (1 - (1 - t) ** 3));
			if (t < 1)
				frame = requestAnimationFrame(tick);
		});
		const settle = setTimeout(() => setValue(end), durationMs + 50);
		return () => {
			cancelAnimationFrame(frame);
			clearTimeout(settle);
		};
	}, [end, durationMs]);
	return value;
}

/** متنی مثل «۲۴۸.۳ میلیارد» یا «۶۰٪»: عدد ابتدای رشته شمرده می‌شود و بقیه‌ی متن ثابت می‌ماند. */
export function AnimatedText({ text }: { text: string }) {
	const numberText = /^[۰۱۲۳۴۵۶۷۸۹]+(?:\.[۰۱۲۳۴۵۶۷۸۹]+)?/.exec(text)?.[0];
	const target = numberText ? Number.parseFloat(faDigits(numberText)) : Number.NaN;
	const decimals = numberText?.includes(".") ? numberText.split(".")[1].length : 0;
	const animated = useCountUp(target);
	if (!numberText)
		return text;
	return `${toFaDigits(animated.toFixed(decimals))}${text.slice(numberText.length)}`;
}
