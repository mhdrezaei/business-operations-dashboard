import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { createEmptyTrafficManualShares } from "./traffic.config";
import { validatedTrafficPredictionSchema } from "./traffic.schema";

describe("validatedTrafficPredictionSchema", () => {
	const validQuarters = {
		q1Percent: 25,
		q2Percent: 25,
		q3Percent: 25,
		q4Percent: 25,
	};

	it("fails when companyType is missing", () => {
		const result = validatedTrafficPredictionSchema.safeParse({
			companyType: null,
			...validQuarters,
			locations: [
				{ location: "TEHRAN", valueYear: 100, valueReceiveYear: 50, incomeYear: 200, expenseYear: 80 },
			],
			manualShares: createEmptyTrafficManualShares(),
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const issue = result.error.issues.find(i => i.path[0] === "companyType");
			expect(issue?.message).toBe(i18next.t("prediction.validation.traffic.companyTypeRequired"));
		}
	});

	it("fails when locations array is empty", () => {
		const result = validatedTrafficPredictionSchema.safeParse({
			companyType: "COLLOCATION",
			...validQuarters,
			locations: [],
			manualShares: createEmptyTrafficManualShares(),
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const issue = result.error.issues.find(i => i.path[0] === "locations");
			expect(issue?.message).toBe(i18next.t("prediction.validation.traffic.locationsRequired"));
		}
	});

	it("fails when duplicate locations are entered (e.g. TEHRAN twice)", () => {
		const result = validatedTrafficPredictionSchema.safeParse({
			companyType: "COLLOCATION",
			...validQuarters,
			locations: [
				{ location: "TEHRAN", valueYear: 100, valueReceiveYear: 50, incomeYear: 200, expenseYear: 80 },
				{ location: "TEHRAN", valueYear: 200, valueReceiveYear: 50, incomeYear: 200, expenseYear: 80 },
			],
			manualShares: createEmptyTrafficManualShares(),
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const issue = result.error.issues.find(i => i.path.join(".") === "locations.1.location");
			expect(issue?.message).toBe(i18next.t("prediction.validation.traffic.locationDuplicate"));
		}
	});

	it("enforces all four metric amounts (valueYear, valueReceiveYear, incomeYear, expenseYear) per location", () => {
		const result = validatedTrafficPredictionSchema.safeParse({
			companyType: "COLLOCATION",
			...validQuarters,
			locations: [
				{ location: "TEHRAN", valueYear: null, valueReceiveYear: null, incomeYear: null, expenseYear: null },
			],
			manualShares: createEmptyTrafficManualShares(),
		});

		expect(result.success).toBe(false);
		if (!result.success) {
			const issuePaths = result.error.issues.map(i => i.path.join("."));
			expect(issuePaths).toContain("locations.0.valueYear");
			expect(issuePaths).toContain("locations.0.valueReceiveYear");
			expect(issuePaths).toContain("locations.0.incomeYear");
			expect(issuePaths).toContain("locations.0.expenseYear");
		}
	});

	it("validates manual shares for active locations", () => {
		const emptyShares = createEmptyTrafficManualShares();

		const resultNoCompany = validatedTrafficPredictionSchema.safeParse({
			companyType: "COLLOCATION",
			...validQuarters,
			locations: [
				{ location: "TEHRAN", valueYear: 100, valueReceiveYear: 50, incomeYear: 200, expenseYear: 80 },
			],
			manualShares: {
				...emptyShares,
				TEHRAN: {
					...emptyShares.TEHRAN,
					value: { mode: "manual", selectedCompanyIds: [], shares: {} },
				},
			},
		});

		expect(resultNoCompany.success).toBe(false);
		if (!resultNoCompany.success) {
			const issue = resultNoCompany.error.issues.find(
				i => i.path.join(".") === "manualShares.TEHRAN.value",
			);
			expect(issue?.message).toBe(i18next.t("prediction.validation.manualShares.companyRequired"));
		}

		const resultInvalidSum = validatedTrafficPredictionSchema.safeParse({
			companyType: "COLLOCATION",
			...validQuarters,
			locations: [
				{ location: "TEHRAN", valueYear: 100, valueReceiveYear: 50, incomeYear: 200, expenseYear: 80 },
			],
			manualShares: {
				...emptyShares,
				TEHRAN: {
					...emptyShares.TEHRAN,
					value: { mode: "manual", selectedCompanyIds: [1], shares: { 1: 90 } },
				},
			},
		});

		expect(resultInvalidSum.success).toBe(false);
		if (!resultInvalidSum.success) {
			const issue = resultInvalidSum.error.issues.find(
				i => i.path.join(".") === "manualShares.TEHRAN.value",
			);
			expect(issue?.message).toBe(i18next.t("prediction.validation.manualShares.sumMustBeHundred"));
		}
	});

	it("succeeds with multiple distinct locations and valid metric values", () => {
		const emptyShares = createEmptyTrafficManualShares();
		const result = validatedTrafficPredictionSchema.safeParse({
			companyType: "COLLOCATION",
			...validQuarters,
			locations: [
				{ location: "TEHRAN", valueYear: 500, valueReceiveYear: 200, incomeYear: 1000, expenseYear: 300 },
				{ location: "COUNTY", valueYear: 300, valueReceiveYear: 150, incomeYear: 600, expenseYear: 250 },
			],
			manualShares: {
				...emptyShares,
				TEHRAN: {
					...emptyShares.TEHRAN,
					value: { mode: "manual", selectedCompanyIds: [1, 2], shares: { 1: 50, 2: 50 } },
				},
			},
		});

		expect(result.success).toBe(true);
	});
});
