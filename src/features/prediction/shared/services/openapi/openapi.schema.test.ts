import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { createEmptyOpenApiFields } from "./openapi.config";
import { validatedOpenApiPredictionSchema } from "./openapi.schema";

describe("validatedOpenApiPredictionSchema", () => {
	const validQuarters = {
		q1Percent: 25,
		q2Percent: 25,
		q3Percent: 25,
		q4Percent: 25,
	};

	it("fails validation when quarter percentages are invalid", () => {
		const emptyFields = createEmptyOpenApiFields();
		const result = validatedOpenApiPredictionSchema.safeParse({
			...emptyFields,
			q1Percent: 10,
			q2Percent: 10,
			q3Percent: 10,
			q4Percent: 10, // sum = 40
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const quarterIssue = result.error.issues.find(i => i.path[0] === "q1Percent");
			expect(quarterIssue).toBeDefined();
			expect(quarterIssue?.message).toBe(i18next.t("prediction.validation.quarters.sumMustBeHundred"));
		}
	});

	it("enforces required amount fields for active operations in LEGACY model", () => {
		const emptyFields = createEmptyOpenApiFields();
		const result = validatedOpenApiPredictionSchema.safeParse({
			...emptyFields,
			...validQuarters,
			openapiModel: "LEGACY",
			// All amount fields are null by default
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const issuePaths = result.error.issues.map(i => i.path.join("."));
			expect(issuePaths).toContain("billInquiryValueYear");
			expect(issuePaths).toContain("billInquiryIncomeYear");
			expect(issuePaths).toContain("billInquiryExpenseYear");
			expect(issuePaths).toContain("receiptRegisterValueYear");
			expect(issuePaths).toContain("receiptRegisterIncomeYear");
			expect(issuePaths).toContain("receiptRegisterExpenseYear");
		}
	});

	it("fails when a manual share section has no selected companies", () => {
		const emptyFields = createEmptyOpenApiFields();
		const result = validatedOpenApiPredictionSchema.safeParse({
			...emptyFields,
			...validQuarters,
			openapiModel: "LEGACY",
			billInquiryValueYear: 100,
			billInquiryIncomeYear: 200,
			billInquiryExpenseYear: 50,
			receiptRegisterValueYear: 300,
			receiptRegisterIncomeYear: 400,
			receiptRegisterExpenseYear: 80,
			manualShares: {
				...emptyFields.manualShares,
				billInquiry: {
					...emptyFields.manualShares.billInquiry,
					value: {
						mode: "manual",
						selectedCompanyIds: [], // Empty!
						shares: {},
					},
				},
			},
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const manualShareIssue = result.error.issues.find(
				i => i.path.join(".") === "manualShares.billInquiry.value",
			);
			expect(manualShareIssue).toBeDefined();
			expect(manualShareIssue?.message).toBe(i18next.t("prediction.validation.manualShares.companyRequired"));
		}
	});

	it("fails when a manual share section total does not equal 100%", () => {
		const emptyFields = createEmptyOpenApiFields();
		const result = validatedOpenApiPredictionSchema.safeParse({
			...emptyFields,
			...validQuarters,
			openapiModel: "LEGACY",
			billInquiryValueYear: 100,
			billInquiryIncomeYear: 200,
			billInquiryExpenseYear: 50,
			receiptRegisterValueYear: 300,
			receiptRegisterIncomeYear: 400,
			receiptRegisterExpenseYear: 80,
			manualShares: {
				...emptyFields.manualShares,
				billInquiry: {
					...emptyFields.manualShares.billInquiry,
					value: {
						mode: "manual",
						selectedCompanyIds: [1],
						shares: { 1: 85 }, // sum is 85, not 100
					},
				},
			},
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const manualShareIssue = result.error.issues.find(
				i => i.path.join(".") === "manualShares.billInquiry.value",
			);
			expect(manualShareIssue).toBeDefined();
			expect(manualShareIssue?.message).toBe(i18next.t("prediction.validation.manualShares.sumMustBeHundred"));
		}
	});

	it("succeeds when all required amounts and valid manual shares (sum=100) are provided", () => {
		const emptyFields = createEmptyOpenApiFields();
		const result = validatedOpenApiPredictionSchema.safeParse({
			...emptyFields,
			...validQuarters,
			openapiModel: "LEGACY",
			billInquiryValueYear: 100,
			billInquiryIncomeYear: 200,
			billInquiryExpenseYear: 50,
			receiptRegisterValueYear: 300,
			receiptRegisterIncomeYear: 400,
			receiptRegisterExpenseYear: 80,
			manualShares: {
				...emptyFields.manualShares,
				billInquiry: {
					...emptyFields.manualShares.billInquiry,
					value: {
						mode: "manual",
						selectedCompanyIds: [1, 2],
						shares: { 1: 40, 2: 60 },
					},
				},
			},
		});

		expect(result.success).toBe(true);
	});
});
