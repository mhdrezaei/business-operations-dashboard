import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { buildPredictionSchema } from "./prediction.schema";

describe("buildPredictionSchema (Base Schema)", () => {
	const schemaWithoutService = buildPredictionSchema(null);

	it("fails validation when base required fields (serviceId, serviceCode, fiscalYear) are missing/null", () => {
		const invalidValues = {
			recordId: null,
			serviceId: null,
			serviceCode: null,
			fiscalYear: null,
			note: "",
			serviceFields: {},
		};

		const result = schemaWithoutService.safeParse(invalidValues);
		expect(result.success).toBe(false);
		if (!result.success) {
			const issuePaths = result.error.issues.map(issue => issue.path.join("."));
			expect(issuePaths).toContain("serviceId");
			expect(issuePaths).toContain("serviceCode");
			expect(issuePaths).toContain("fiscalYear");

			const serviceIdIssue = result.error.issues.find(i => i.path[0] === "serviceId");
			expect(serviceIdIssue?.message).toBe(i18next.t("prediction.validation.base.serviceRequired"));

			const serviceCodeIssue = result.error.issues.find(i => i.path[0] === "serviceCode");
			expect(serviceCodeIssue?.message).toBe(i18next.t("prediction.validation.base.serviceCodeRequired"));

			const fiscalYearIssue = result.error.issues.find(i => i.path[0] === "fiscalYear");
			expect(fiscalYearIssue?.message).toBe(i18next.t("prediction.validation.base.fiscalYearRequired"));
		}
	});

	it("enforces fiscalYear range between 1390 and 1450", () => {
		const baseValues = {
			recordId: null,
			serviceId: 1,
			serviceCode: "custom",
			note: "Test note",
			serviceFields: {},
		};

		expect(schemaWithoutService.safeParse({ ...baseValues, fiscalYear: 1389 }).success).toBe(false);
		expect(schemaWithoutService.safeParse({ ...baseValues, fiscalYear: 1451 }).success).toBe(false);
		expect(schemaWithoutService.safeParse({ ...baseValues, fiscalYear: 1404 }).success).toBe(true);
	});

	it("validates recordId as positive integer or null", () => {
		const baseValues = {
			serviceId: 1,
			serviceCode: "custom",
			fiscalYear: 1404,
			note: "",
			serviceFields: {},
		};

		expect(schemaWithoutService.safeParse({ ...baseValues, recordId: null }).success).toBe(true);
		expect(schemaWithoutService.safeParse({ ...baseValues, recordId: 123 }).success).toBe(true);
		expect(schemaWithoutService.safeParse({ ...baseValues, recordId: 0 }).success).toBe(false);
		expect(schemaWithoutService.safeParse({ ...baseValues, recordId: -5 }).success).toBe(false);
		expect(schemaWithoutService.safeParse({ ...baseValues, recordId: 1.5 }).success).toBe(false);
	});

	it("attaches service-specific schema when known serviceCode is passed", () => {
		const pspSchema = buildPredictionSchema("psp");
		const valuesWithPsp = {
			recordId: null,
			serviceId: 2,
			serviceCode: "psp",
			fiscalYear: 1404,
			note: "",
			serviceFields: {
				// empty serviceFields will fail psp schema validation
			},
		};

		const result = pspSchema.safeParse(valuesWithPsp);
		expect(result.success).toBe(false);
		if (!result.success) {
			const issuePaths = result.error.issues.map(issue => issue.path.join("."));
			expect(issuePaths.some(path => path.startsWith("serviceFields"))).toBe(true);
		}
	});
});
