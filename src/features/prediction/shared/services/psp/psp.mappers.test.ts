import type { PspPredictionYearDto } from "../../../api/predictions.api";
import type { PredictionFormValues } from "../../model/prediction.form.types";
import { describe, expect, it } from "vitest";
import {
	buildYearlyValueIncomeSharePayload,
	dtoToPspPredictionForm,
	findPspPredictionByFiscalYear,
	findYearlyValueIncomePredictionByFiscalYear,
	normalizeYearlyValueIncomeManualShares,
	pspPredictionFormToPayload,
	yearlyValueIncomePredictionToListRow,
} from "./psp.mappers";

describe("pSP / Yearly Value Income Mappers", () => {
	const samplePspRecord: PspPredictionYearDto = {
		id: 21,
		service: 5,
		fiscal_year: 1404,
		company_type: "IPG",
		value_year: "1500.50",
		income_year: "2500.00",
		q1_percent: 25,
		q2_percent: 25,
		q3_percent: 25,
		q4_percent: 25,
		manual_shares: {
			value: { 10: 40, 20: 60 },
			income: null,
		},
		note: "PSP test note",
		created_at: "2026-01-01T10:00:00Z",
		updated_at: "2026-01-02T12:00:00Z",
	};

	describe("normalizeYearlyValueIncomeManualShares & buildYearlyValueIncomeSharePayload", () => {
		it("normalizes direct company share key-value pairs into structured manual section", () => {
			const directShares = {
				value: { 10: 40, 20: 60 },
			};
			const normalized = normalizeYearlyValueIncomeManualShares(directShares);

			expect(normalized.value.mode).toBe("manual");
			expect(normalized.value.selectedCompanyIds).toEqual([10, 20]);
			expect(normalized.value.shares).toEqual({ 10: 40, 20: 60 });
			expect(normalized.income.mode).toBe("auto");
		});

		it("builds payload with only manual mode metrics having non-zero shares", () => {
			const manualShares = {
				value: {
					mode: "manual" as const,
					selectedCompanyIds: [10, 20],
					shares: { 10: 50, 20: 50, 30: 0 },
				},
				income: {
					mode: "auto" as const,
					selectedCompanyIds: [],
					shares: {},
				},
			};

			const payload = buildYearlyValueIncomeSharePayload(manualShares);
			expect(payload.value).toEqual({ 10: 50, 20: 50 });
			expect(payload.income).toBeUndefined(); // auto mode is filtered out
		});
	});

	describe("dtoToPspPredictionForm", () => {
		it("maps PspPredictionYearDto to Form Values", () => {
			const form = dtoToPspPredictionForm(samplePspRecord);

			expect(form.recordId).toBe(21);
			expect(form.fiscalYear).toBe(1404);
			expect(form.note).toBe("PSP test note");
			expect(form.serviceFields).toMatchObject({
				companyType: "IPG",
				valueYear: 1500.5,
				incomeYear: 2500,
				q1Percent: 25,
				q2Percent: 25,
				q3Percent: 25,
				q4Percent: 25,
			});
			expect(form.serviceFields?.manualShares.value.selectedCompanyIds).toEqual([10, 20]);
		});
	});

	describe("pspPredictionFormToPayload", () => {
		it("converts PredictionFormValues to PspPredictionPayload including company_type", () => {
			const formValues: PredictionFormValues = {
				recordId: 21,
				serviceId: 5,
				serviceCode: "psp",
				fiscalYear: 1404,
				note: "Saving PSP",
				serviceFields: {
					companyType: "IPG",
					valueYear: 1000,
					incomeYear: 2000,
					q1Percent: 25,
					q2Percent: 25,
					q3Percent: 25,
					q4Percent: 25,
					manualShares: {
						value: {
							mode: "manual",
							selectedCompanyIds: [1],
							shares: { 1: 100 },
						},
						income: {
							mode: "auto",
							selectedCompanyIds: [],
							shares: {},
						},
					},
				},
			};

			const payload = pspPredictionFormToPayload(formValues);

			expect(payload).toEqual({
				service: 5,
				fiscal_year: 1404,
				company_type: "IPG",
				value_year: 1000,
				income_year: 2000,
				q1_percent: 25,
				q2_percent: 25,
				q3_percent: 25,
				q4_percent: 25,
				manual_shares: {
					value: { 1: 100 },
				},
				note: "Saving PSP",
			});
		});
	});

	describe("findPspPredictionByFiscalYear & findYearlyValueIncomePredictionByFiscalYear", () => {
		const records: PspPredictionYearDto[] = [
			{ ...samplePspRecord, id: 1, fiscal_year: 1404, company_type: "IPG" },
			{ ...samplePspRecord, id: 2, fiscal_year: 1405, company_type: "IPG" },
			{ ...samplePspRecord, id: 3, fiscal_year: 1405, company_type: "CP" },
		];

		it("matches record by both fiscal year and company type", () => {
			expect(findPspPredictionByFiscalYear(records, 1404, { companyType: "IPG" })?.id).toBe(1);
			expect(findPspPredictionByFiscalYear(records, 1405, { companyType: "IPG" })?.id).toBe(2);
			expect(findPspPredictionByFiscalYear(records, 1405, { companyType: "CP" })?.id).toBe(3);
		});

		it("returns null if companyType or fiscalYear does not match or is missing", () => {
			expect(findPspPredictionByFiscalYear(records, 1406, { companyType: "IPG" })).toBeNull();
			expect(findPspPredictionByFiscalYear(records, 1404, { companyType: null })).toBeNull();
			expect(findPspPredictionByFiscalYear(records, null, { companyType: "IPG" })).toBeNull();
		});

		it("findYearlyValueIncomePredictionByFiscalYear matches without companyType constraint when not provided", () => {
			expect(findYearlyValueIncomePredictionByFiscalYear(records, 1404)?.id).toBe(1);
		});
	});

	describe("yearlyValueIncomePredictionToListRow", () => {
		it("transforms record into PredictionListRow with companyType in preview for PSP", () => {
			const row = yearlyValueIncomePredictionToListRow(samplePspRecord, {
				serviceId: 5,
				serviceCode: "psp",
				serviceLabel: "PSP Service",
			});

			expect(row.id).toBe(21);
			expect(row.serviceId).toBe(5);
			expect(row.serviceCode).toBe("psp");
			expect(row.serviceLabel).toBe("PSP Service");
			expect(row.companyType).toBe("IPG");
			expect(row.fiscalYear).toBe(1404);
			expect(row.preview).toContain("IPG");
			expect(row.preview).toContain("1,500.5");
			expect(row.preview).toContain("2,500");
			expect(row.raw).toBe(samplePspRecord);
		});
	});
});
