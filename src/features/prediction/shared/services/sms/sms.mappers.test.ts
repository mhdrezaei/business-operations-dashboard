import type { CompanyDto } from "#src/api/common/common.types";
import type { SmsPredictionYearDto } from "../../../api/predictions.api";
import type { PredictionFormValues } from "../../model/prediction.form.types";
import { describe, expect, it } from "vitest";
import {
	dtoToSmsPredictionForm,
	findSmsPredictionByFiscalYear,
	smsPredictionFormToPayload,
	smsPredictionToListRow,
} from "./sms.mappers";

describe("sMS Prediction Mappers", () => {
	const sampleCompanies: CompanyDto[] = [
		{ id: 1, name: "Company 1", code: "C1", company_type: "CP" } as any,
		{ id: 2, name: "Company 2", code: "C2", company_type: "CP" } as any,
		{ id: 3, name: "Company 3", code: "C3", company_type: "IPG" } as any, // Different company_type
	];

	const sampleSmsRecord: SmsPredictionYearDto = {
		id: 31,
		service: 6,
		fiscal_year: 1404,
		company_type: "CP",
		value_year: "1000000",
		income_year: "15000000",
		expense_year: "10000000",
		price_buy: "10.00",
		price_sell: "15.00",
		q1_percent: 25,
		q2_percent: 25,
		q3_percent: 25,
		q4_percent: 25,
		manual_shares: {
			value: { 1: 40, 2: 60 },
			channels: {
				value: {
					MCI_FA: 50,
					IRANCELL_FA: 50,
				},
			},
		},
		note: "SMS Prediction Note",
		created_at: "2026-01-01T00:00:00Z",
		updated_at: "2026-01-02T00:00:00Z",
	};

	describe("dtoToSmsPredictionForm", () => {
		it("maps SmsPredictionYearDto to Form Values including manual shares and channels", () => {
			const form = dtoToSmsPredictionForm(sampleSmsRecord);

			expect(form.recordId).toBe(31);
			expect(form.fiscalYear).toBe(1404);
			expect(form.note).toBe("SMS Prediction Note");
			expect(form.serviceFields).toMatchObject({
				companyType: "CP",
				valueYear: 1000000,
				incomeYear: 15000000,
				expenseYear: 10000000,
				priceBuy: 10,
				priceSell: 15,
				q1Percent: 25,
				q2Percent: 25,
				q3Percent: 25,
				q4Percent: 25,
			});

			// Verify normalized manual shares
			const manualShares = form.serviceFields?.manualShares;
			expect(manualShares?.value.mode).toBe("manual");
			expect(manualShares?.value.selectedCompanyIds).toEqual([1, 2]);
			expect(manualShares?.value.shares).toEqual({ 1: 40, 2: 60 });

			// Verify normalized channels
			const channels = form.serviceFields?.channels;
			expect(channels?.value.MCI_FA).toBe(50);
			expect(channels?.value.IRANCELL_FA).toBe(50);
			expect(channels?.value.MCI_EN).toBeNull();
		});
	});

	describe("smsPredictionFormToPayload", () => {
		it("converts Form Values to SmsPredictionPayload filtering companies by company_type", () => {
			const formValues: PredictionFormValues = {
				recordId: 31,
				serviceId: 6,
				serviceCode: "sms",
				fiscalYear: 1404,
				note: "Submit SMS",
				serviceFields: {
					companyType: "CP",
					valueYear: 500000,
					incomeYear: 7500000,
					expenseYear: 5000000,
					priceBuy: 10,
					priceSell: 15,
					q1Percent: 25,
					q2Percent: 25,
					q3Percent: 25,
					q4Percent: 25,
					manualShares: {
						value: {
							mode: "manual",
							selectedCompanyIds: [1, 2, 3], // 3 has company_type IPG, so should be filtered out!
							shares: { 1: 50, 2: 50, 3: 20 },
						},
						income: { mode: "auto", selectedCompanyIds: [], shares: {} },
						expense: { mode: "auto", selectedCompanyIds: [], shares: {} },
					},
					channels: {
						value: {
							MCI_FA: 60,
							IRANCELL_FA: 40,
							MCI_EN: null,
							IRANCELL_EN: null,
							OTHER_FA: null,
							OTHER_EN: null,
						},
						income: {
							MCI_FA: null,
							MCI_EN: null,
							IRANCELL_FA: null,
							IRANCELL_EN: null,
							OTHER_FA: null,
							OTHER_EN: null,
						},
						expense: {
							MCI_FA: null,
							MCI_EN: null,
							IRANCELL_FA: null,
							IRANCELL_EN: null,
							OTHER_FA: null,
							OTHER_EN: null,
						},
					},
				},
			};

			const payload = smsPredictionFormToPayload(formValues, sampleCompanies);

			expect(payload.service).toBe(6);
			expect(payload.fiscal_year).toBe(1404);
			expect(payload.company_type).toBe("CP");
			expect(payload.value_year).toBe(500000);
			expect(payload.price_buy).toBe(10);
			expect(payload.price_sell).toBe(15);
			// Company 3 was excluded because its company_type is IPG, not CP
			expect(payload.manual_shares.value).toEqual({ 1: 50, 2: 50 });
			// Channels should be included only for manual metric (value)
			expect((payload.manual_shares as any).channels).toEqual({
				value: {
					MCI_FA: 60,
					IRANCELL_FA: 40,
				},
			});
		});
	});

	describe("findSmsPredictionByFiscalYear", () => {
		const records: SmsPredictionYearDto[] = [
			{ ...sampleSmsRecord, id: 1, fiscal_year: 1404, company_type: "CP" },
			{ ...sampleSmsRecord, id: 2, fiscal_year: 1405, company_type: "CP" },
			{ ...sampleSmsRecord, id: 3, fiscal_year: 1405, company_type: "COLLOCATION" },
		];

		it("matches record by fiscal year and matching company type", () => {
			expect(findSmsPredictionByFiscalYear(records, 1404, { companyType: "CP" })?.id).toBe(1);
			expect(findSmsPredictionByFiscalYear(records, 1405, { companyType: "CP" })?.id).toBe(2);
			expect(findSmsPredictionByFiscalYear(records, 1405, { companyType: "COLLOCATION" })?.id).toBe(3);
		});

		it("returns null if companyType or fiscalYear does not match or is absent", () => {
			expect(findSmsPredictionByFiscalYear(records, 1406, { companyType: "CP" })).toBeNull();
			expect(findSmsPredictionByFiscalYear(records, 1404, { companyType: null })).toBeNull();
			expect(findSmsPredictionByFiscalYear(records, null, { companyType: "CP" })).toBeNull();
		});
	});

	describe("smsPredictionToListRow", () => {
		it("transforms record into PredictionListRow with formatted price preview", () => {
			const row = smsPredictionToListRow(sampleSmsRecord, {
				serviceId: 6,
				serviceCode: "sms",
				serviceLabel: "SMS Service",
			});

			expect(row.id).toBe(31);
			expect(row.serviceId).toBe(6);
			expect(row.serviceCode).toBe("sms");
			expect(row.companyType).toBe("CP");
			expect(row.fiscalYear).toBe(1404);
			expect(row.preview).toContain("CP");
			expect(row.preview).toContain("1,000,000");
			expect(row.preview).toContain("10");
			expect(row.preview).toContain("15");
			expect(row.raw).toBe(sampleSmsRecord);
		});
	});
});
