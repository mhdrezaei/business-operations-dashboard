import { describe, expect, it } from "vitest";
import {
	formatPredictionNumber,
	getCompanyTypePlaceholderKey,
	getRecordQuarterPercents,
	isAvailablePredictionCompanyType,
	isSupportedPredictionService,
	normalizePredictionServiceCode,
	pickQuarterFields,
	PREDICTION_FISCAL_YEAR_OPTIONS,
	resolvePredictionServiceCode,
	toNullableNumber,
	toNumberOrZero,
} from "./prediction.helpers";

describe("service code normalization & resolution", () => {
	it("normalizes service code strings by trimming and converting to lowercase", () => {
		expect(normalizePredictionServiceCode("  SMS  ")).toBe("sms");
		expect(normalizePredictionServiceCode("OpenAPI")).toBe("openapi");
		expect(normalizePredictionServiceCode("traffic")).toBe("traffic");
		expect(normalizePredictionServiceCode("")).toBe("");
		expect(normalizePredictionServiceCode(null)).toBe("");
		expect(normalizePredictionServiceCode(undefined)).toBe("");
	});

	it("resolves valid service code or returns null for empty/invalid values", () => {
		expect(resolvePredictionServiceCode("sms" as any)).toBe("sms");
		expect(resolvePredictionServiceCode("  PSP  " as any)).toBe("psp");
		expect(resolvePredictionServiceCode(null)).toBeNull();
		expect(resolvePredictionServiceCode("" as any)).toBeNull();
	});
});

describe("prediction availability", () => {
	it("only exposes services implemented by the prediction registry", () => {
		expect(isSupportedPredictionService("sms")).toBe(true);
		expect(isSupportedPredictionService(" TRAFFIC ")).toBe(true);
		expect(isSupportedPredictionService("sms-commission")).toBe(false);
		expect(isSupportedPredictionService("commercial")).toBe(false);
		expect(isSupportedPredictionService(null)).toBe(false);
		expect(isSupportedPredictionService(undefined)).toBe(false);
		expect(isSupportedPredictionService(123)).toBe(false);
	});

	it("limits PSP to IPG and keeps every other company type", () => {
		expect(isAvailablePredictionCompanyType("psp", "IPG")).toBe(true);
		expect(isAvailablePredictionCompanyType(" PSP ", " ipg ")).toBe(true);
		expect(isAvailablePredictionCompanyType("psp", "CP")).toBe(false);
		expect(isAvailablePredictionCompanyType("traffic", "COLLOCATION")).toBe(true);
		expect(isAvailablePredictionCompanyType("sms", "COLLOCATION")).toBe(true);
	});

	it("offers the fixed fiscal years 1404..1409", () => {
		expect(PREDICTION_FISCAL_YEAR_OPTIONS.map(option => option.value)).toEqual([1404, 1405, 1406, 1407, 1408, 1409]);
		expect(PREDICTION_FISCAL_YEAR_OPTIONS.map(option => option.label)).toEqual(["1404", "1405", "1406", "1407", "1408", "1409"]);
	});
});

describe("getCompanyTypePlaceholderKey", () => {
	it("returns specific placeholder key for traffic service", () => {
		expect(getCompanyTypePlaceholderKey("traffic")).toBe("prediction.placeholders.selectTrafficCompanyType");
	});

	it("returns default placeholder key for all other services", () => {
		expect(getCompanyTypePlaceholderKey("psp")).toBe("prediction.placeholders.selectCompanyType");
		expect(getCompanyTypePlaceholderKey("sms")).toBe("prediction.placeholders.selectCompanyType");
		expect(getCompanyTypePlaceholderKey("openapi")).toBe("prediction.placeholders.selectCompanyType");
		expect(getCompanyTypePlaceholderKey(null)).toBe("prediction.placeholders.selectCompanyType");
	});
});

describe("pickQuarterFields", () => {
	it("keeps the quarters and drops everything else", () => {
		expect(pickQuarterFields({ q1Percent: 10, q3Percent: 40, valueYear: 5 })).toEqual({
			q1Percent: 10,
			q2Percent: null,
			q3Percent: 40,
			q4Percent: null,
		});
		expect(pickQuarterFields(undefined).q1Percent).toBeNull();
	});
});

describe("getRecordQuarterPercents", () => {
	it("extracts quarter percentages in order [q1, q2, q3, q4]", () => {
		const record = {
			q1_percent: 15,
			q2_percent: 25,
			q3_percent: 30,
			q4_percent: 30,
			other_field: "ignored",
		};
		expect(getRecordQuarterPercents(record)).toEqual([15, 25, 30, 30]);
	});

	it("handles empty or null record gracefully", () => {
		expect(getRecordQuarterPercents({})).toEqual([undefined, undefined, undefined, undefined]);
		expect(getRecordQuarterPercents(null)).toEqual([undefined, undefined, undefined, undefined]);
		expect(getRecordQuarterPercents(undefined)).toEqual([undefined, undefined, undefined, undefined]);
	});
});

describe("number parsing and formatting helpers", () => {
	describe("toNullableNumber", () => {
		it("converts valid numbers and numeric strings to number", () => {
			expect(toNullableNumber(42)).toBe(42);
			expect(toNullableNumber("42")).toBe(42);
			expect(toNullableNumber("3.14")).toBe(3.14);
			expect(toNullableNumber(0)).toBe(0);
			expect(toNullableNumber(-10)).toBe(-10);
		});

		it("returns null for null, undefined, empty string or non-numeric values", () => {
			expect(toNullableNumber(null)).toBeNull();
			expect(toNullableNumber(undefined)).toBeNull();
			expect(toNullableNumber("")).toBeNull();
			expect(toNullableNumber("abc")).toBeNull();
			expect(toNullableNumber(Number.NaN)).toBeNull();
			expect(toNullableNumber(Number.POSITIVE_INFINITY)).toBeNull();
		});
	});

	describe("toNumberOrZero", () => {
		it("returns number when valid, or 0 when null/empty/invalid", () => {
			expect(toNumberOrZero(50)).toBe(50);
			expect(toNumberOrZero("100")).toBe(100);
			expect(toNumberOrZero(null)).toBe(0);
			expect(toNumberOrZero(undefined)).toBe(0);
			expect(toNumberOrZero("")).toBe(0);
			expect(toNumberOrZero("invalid")).toBe(0);
		});
	});

	describe("formatPredictionNumber", () => {
		it("formats numeric values with en-US thousands separators", () => {
			expect(formatPredictionNumber(1000)).toBe("1,000");
			expect(formatPredictionNumber("1234567")).toBe("1,234,567");
			expect(formatPredictionNumber(0)).toBe("0");
			expect(formatPredictionNumber(12.34)).toBe("12.34");
		});

		it("returns '-' when value is null, undefined, empty or invalid", () => {
			expect(formatPredictionNumber(null)).toBe("-");
			expect(formatPredictionNumber(undefined)).toBe("-");
			expect(formatPredictionNumber("")).toBe("-");
			expect(formatPredictionNumber("not_a_number")).toBe("-");
		});
	});
});
