import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { createEmptySmsChannelShares, createEmptySmsManualShares } from "./sms.config";
import { validatedSmsPredictionSchema } from "./sms.schema";

describe("validatedSmsPredictionSchema", () => {
	const validQuarters = {
		q1Percent: 25,
		q2Percent: 25,
		q3Percent: 25,
		q4Percent: 25,
	};

	const completeChannelValues = {
		MCI_FA: 20,
		MCI_EN: 10,
		IRANCELL_FA: 30,
		IRANCELL_EN: 10,
		OTHER_FA: 15,
		OTHER_EN: 15, // sum = 100
	};

	it("requires companyType to be selected", () => {
		const result = validatedSmsPredictionSchema.safeParse({
			companyType: null,
			...validQuarters,
			valueYear: 1000,
			priceBuy: 10,
			priceSell: 15,
			incomeYear: null,
			expenseYear: null,
			manualShares: createEmptySmsManualShares(),
			channels: createEmptySmsChannelShares(),
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const issue = result.error.issues.find(i => i.path[0] === "companyType");
			expect(issue).toBeDefined();
			expect(issue?.message).toBe(i18next.t("prediction.validation.traffic.companyTypeRequired"));
		}
	});

	it("requires valueYear, priceBuy, and priceSell to be valid numbers", () => {
		const result = validatedSmsPredictionSchema.safeParse({
			companyType: "CP",
			...validQuarters,
			valueYear: null,
			priceBuy: null,
			priceSell: null,
			incomeYear: null,
			expenseYear: null,
			manualShares: createEmptySmsManualShares(),
			channels: createEmptySmsChannelShares(),
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const issuePaths = result.error.issues.map(i => i.path[0]);
			expect(issuePaths).toContain("valueYear");
			expect(issuePaths).toContain("priceBuy");
			expect(issuePaths).toContain("priceSell");
		}
	});

	it("accepts null for optional incomeYear and expenseYear", () => {
		const result = validatedSmsPredictionSchema.safeParse({
			companyType: "CP",
			...validQuarters,
			valueYear: 1000,
			priceBuy: 10,
			priceSell: 15,
			incomeYear: null,
			expenseYear: null,
			manualShares: createEmptySmsManualShares(),
			channels: createEmptySmsChannelShares(),
		});

		expect(result.success).toBe(true);
	});

	it("rejects negative numbers for prices and value", () => {
		const result = validatedSmsPredictionSchema.safeParse({
			companyType: "CP",
			...validQuarters,
			valueYear: -1,
			priceBuy: -10,
			priceSell: 15,
			incomeYear: null,
			expenseYear: null,
			manualShares: createEmptySmsManualShares(),
			channels: createEmptySmsChannelShares(),
		});

		expect(result.success).toBe(false);
	});

	describe("manual shares & channel percentages validation", () => {
		it("fails when manual mode has incomplete channels (null values)", () => {
			const result = validatedSmsPredictionSchema.safeParse({
				companyType: "CP",
				...validQuarters,
				valueYear: 1000,
				priceBuy: 10,
				priceSell: 15,
				incomeYear: null,
				expenseYear: null,
				manualShares: {
					...createEmptySmsManualShares(),
					value: { mode: "manual", selectedCompanyIds: [1], shares: { 1: 100 } },
				},
				channels: {
					...createEmptySmsChannelShares(),
					value: {
						MCI_FA: 50,
						MCI_EN: null, // incomplete!
						IRANCELL_FA: 50,
						IRANCELL_EN: 0,
						OTHER_FA: 0,
						OTHER_EN: 0,
					},
				},
			});

			expect(result.success).toBe(false);
			if (!result.success) {
				const channelIssue = result.error.issues.find(i => i.path.join(".") === "channels.value");
				expect(channelIssue?.message).toBe(i18next.t("prediction.validation.sms.channelsRequired"));
			}
		});

		it("fails when manual mode channel percentages sum does not equal 100%", () => {
			const result = validatedSmsPredictionSchema.safeParse({
				companyType: "CP",
				...validQuarters,
				valueYear: 1000,
				priceBuy: 10,
				priceSell: 15,
				incomeYear: null,
				expenseYear: null,
				manualShares: {
					...createEmptySmsManualShares(),
					value: { mode: "manual", selectedCompanyIds: [1], shares: { 1: 100 } },
				},
				channels: {
					...createEmptySmsChannelShares(),
					value: {
						MCI_FA: 20,
						MCI_EN: 20,
						IRANCELL_FA: 20,
						IRANCELL_EN: 10,
						OTHER_FA: 10,
						OTHER_EN: 10, // sum = 90
					},
				},
			});

			expect(result.success).toBe(false);
			if (!result.success) {
				const channelIssue = result.error.issues.find(i => i.path.join(".") === "channels.value");
				expect(channelIssue?.message).toBe(i18next.t("prediction.validation.manualShares.sumMustBeHundred"));
			}
		});

		it("succeeds with valid manual shares and channels summing to 100%", () => {
			const result = validatedSmsPredictionSchema.safeParse({
				companyType: "CP",
				...validQuarters,
				valueYear: 1000,
				priceBuy: 10,
				priceSell: 15,
				incomeYear: 15000,
				expenseYear: 10000,
				manualShares: {
					...createEmptySmsManualShares(),
					value: { mode: "manual", selectedCompanyIds: [1, 2], shares: { 1: 30, 2: 70 } },
				},
				channels: {
					...createEmptySmsChannelShares(),
					value: completeChannelValues,
				},
			});

			expect(result.success).toBe(true);
		});
	});
});
