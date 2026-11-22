import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { shahkarPredictionService } from "../shahkar/shahkar.registry";
import { createEmptyPspManualShares } from "./psp.config";
import { validatedPspPredictionSchema } from "./psp.schema";

describe("pSP & Shahkar Schemas", () => {
	const validQuarters = {
		q1Percent: 25,
		q2Percent: 25,
		q3Percent: 25,
		q4Percent: 25,
	};

	describe("validatedPspPredictionSchema", () => {
		it("requires companyType for PSP", () => {
			const result = validatedPspPredictionSchema.safeParse({
				companyType: null,
				...validQuarters,
				valueYear: 100,
				incomeYear: 200,
				manualShares: createEmptyPspManualShares(),
			});

			expect(result.success).toBe(false);
			if (!result.success) {
				const companyIssue = result.error.issues.find(i => i.path[0] === "companyType");
				expect(companyIssue).toBeDefined();
			}
		});

		it("requires valueYear and incomeYear to be non-negative numbers", () => {
			const resultNegative = validatedPspPredictionSchema.safeParse({
				companyType: "IPG",
				...validQuarters,
				valueYear: -10,
				incomeYear: 200,
				manualShares: createEmptyPspManualShares(),
			});
			expect(resultNegative.success).toBe(false);

			const resultMissing = validatedPspPredictionSchema.safeParse({
				companyType: "IPG",
				...validQuarters,
				valueYear: null,
				incomeYear: null,
				manualShares: createEmptyPspManualShares(),
			});
			expect(resultMissing.success).toBe(false);
		});

		it("validates manual shares sum to 100% and have companies selected", () => {
			const resultNoCompanies = validatedPspPredictionSchema.safeParse({
				companyType: "IPG",
				...validQuarters,
				valueYear: 100,
				incomeYear: 200,
				manualShares: {
					value: { mode: "manual", selectedCompanyIds: [], shares: {} },
					income: { mode: "auto", selectedCompanyIds: [], shares: {} },
				},
			});
			expect(resultNoCompanies.success).toBe(false);
			if (!resultNoCompanies.success) {
				const shareIssue = resultNoCompanies.error.issues.find(i => i.path.join(".") === "manualShares.value");
				expect(shareIssue?.message).toBe(i18next.t("prediction.validation.manualShares.companyRequired"));
			}

			const resultInvalidSum = validatedPspPredictionSchema.safeParse({
				companyType: "IPG",
				...validQuarters,
				valueYear: 100,
				incomeYear: 200,
				manualShares: {
					value: { mode: "manual", selectedCompanyIds: [1], shares: { 1: 75 } },
					income: { mode: "auto", selectedCompanyIds: [], shares: {} },
				},
			});
			expect(resultInvalidSum.success).toBe(false);
			if (!resultInvalidSum.success) {
				const shareIssue = resultInvalidSum.error.issues.find(i => i.path.join(".") === "manualShares.value");
				expect(shareIssue?.message).toBe(i18next.t("prediction.validation.manualShares.sumMustBeHundred"));
			}
		});

		it("succeeds with valid PSP data", () => {
			const result = validatedPspPredictionSchema.safeParse({
				companyType: "IPG",
				...validQuarters,
				valueYear: 100,
				incomeYear: 200,
				manualShares: {
					value: { mode: "manual", selectedCompanyIds: [1, 2], shares: { 1: 50, 2: 50 } },
					income: { mode: "auto", selectedCompanyIds: [], shares: {} },
				},
			});
			expect(result.success).toBe(true);
		});
	});

	describe("shahkar Schema (without requireCompanyType)", () => {
		const shahkarSchema = shahkarPredictionService.schema;

		it("allows null/omitted companyType for Shahkar", () => {
			const result = shahkarSchema.safeParse({
				companyType: null,
				...validQuarters,
				valueYear: 500,
				incomeYear: 1000,
				manualShares: createEmptyPspManualShares(),
			});

			expect(result.success).toBe(true);
		});

		it("still validates quarters and non-negative amount requirements", () => {
			const result = shahkarSchema.safeParse({
				companyType: null,
				q1Percent: 10,
				q2Percent: 10,
				q3Percent: 10,
				q4Percent: 10, // sum 40
				valueYear: 500,
				incomeYear: 1000,
				manualShares: createEmptyPspManualShares(),
			});

			expect(result.success).toBe(false);
		});
	});
});
