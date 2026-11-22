import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { addQuarterIssues, quarterPercentSchema, requiredNonNegativeNumber } from "./prediction.validation";

describe("requiredNonNegativeNumber", () => {
	const schema = requiredNonNegativeNumber("Field is required and must be non-negative");

	it("accepts zero and positive numbers", () => {
		expect(schema.safeParse(0).success).toBe(true);
		expect(schema.safeParse(10).success).toBe(true);
		expect(schema.safeParse(99.99).success).toBe(true);
	});

	it("rejects negative numbers", () => {
		const result = schema.safeParse(-1);
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues[0].message).toBe("Field is required and must be non-negative");
		}
	});

	it("rejects non-numeric values", () => {
		expect(schema.safeParse(null).success).toBe(false);
		expect(schema.safeParse(undefined).success).toBe(false);
		expect(schema.safeParse("10").success).toBe(false);
	});
});

describe("quarterPercentSchema", () => {
	it("accepts integers between 1 and 100, and null", () => {
		expect(quarterPercentSchema.safeParse(1).success).toBe(true);
		expect(quarterPercentSchema.safeParse(50).success).toBe(true);
		expect(quarterPercentSchema.safeParse(100).success).toBe(true);
		expect(quarterPercentSchema.safeParse(null).success).toBe(true);
	});

	it("rejects zero, negative numbers, numbers greater than 100, and decimals", () => {
		expect(quarterPercentSchema.safeParse(0).success).toBe(false);
		expect(quarterPercentSchema.safeParse(-5).success).toBe(false);
		expect(quarterPercentSchema.safeParse(101).success).toBe(false);
		expect(quarterPercentSchema.safeParse(25.5).success).toBe(false);
		expect(quarterPercentSchema.safeParse(undefined).success).toBe(false);
	});
});

describe("addQuarterIssues", () => {
	function runAddQuarterIssues(quarters: [number | null, number | null, number | null, number | null]) {
		const testSchema = z.tuple([
			z.number().nullable(),
			z.number().nullable(),
			z.number().nullable(),
			z.number().nullable(),
		]).superRefine((val, ctx) => {
			addQuarterIssues(val, ctx);
		});

		return testSchema.safeParse(quarters);
	}

	it("returns issue with allRequired message when quarters are incomplete and first 3 are not all filled", () => {
		const result = runAddQuarterIssues([25, null, null, null]);
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues).toHaveLength(1);
			expect(result.error.issues[0].path).toEqual(["q1Percent"]);
			expect(result.error.issues[0].message).toBe(i18next.t("prediction.validation.quarters.allRequired"));
		}
	});

	it("returns issue with sumOfThreeTooLarge message when first three are filled but Q4 is null", () => {
		// This happens in UI when Q1+Q2+Q3 >= 100 so Q4 is left empty
		const result = runAddQuarterIssues([50, 30, 20, null]);
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues).toHaveLength(1);
			expect(result.error.issues[0].path).toEqual(["q1Percent"]);
			expect(result.error.issues[0].message).toBe(i18next.t("prediction.validation.quarters.sumOfThreeTooLarge"));
		}
	});

	it("returns issue with sumMustBeHundred message when all 4 quarters are filled but sum is not 100", () => {
		const result = runAddQuarterIssues([20, 20, 20, 20]); // sum = 80
		expect(result.success).toBe(false);
		if (!result.success) {
			expect(result.error.issues).toHaveLength(1);
			expect(result.error.issues[0].path).toEqual(["q1Percent"]);
			expect(result.error.issues[0].message).toBe(i18next.t("prediction.validation.quarters.sumMustBeHundred"));
		}
	});

	it("succeeds when all 4 quarters are filled and sum equals 100", () => {
		const result = runAddQuarterIssues([25, 25, 25, 25]);
		expect(result.success).toBe(true);
	});
});
