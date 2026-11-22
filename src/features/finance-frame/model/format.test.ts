import { describe, expect, it } from "vitest";

import { faDigits, numOf, toFaDigits } from "./format";

describe("finance frame number helpers", () => {
	it("converts Persian digits to ASCII", () => {
		expect(faDigits("۲۴۸.۳ میلیارد")).toBe("248.3 میلیارد");
	});

	it("reads the leading number of a Persian label", () => {
		expect(numOf("۲۴۸.۳ میلیارد")).toBe(248.3);
		expect(numOf("نامعتبر")).toBe(0);
	});

	it("converts ASCII digits to Persian", () => {
		expect(toFaDigits("60%")).toBe("۶۰%");
	});
});
