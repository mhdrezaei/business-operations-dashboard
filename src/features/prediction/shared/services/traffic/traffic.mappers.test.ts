import type { CompanyDto } from "#src/api/common/common.types";
import type { TrafficPredictionYearDto } from "../../../api/predictions.api";
import type { PredictionFormValues } from "../../model/prediction.form.types";
import { describe, expect, it } from "vitest";
import {
	dtoToTrafficPredictionForm,
	findTrafficPredictionBySelection,
	trafficPredictionFormToPayload,
	trafficPredictionToListRow,
} from "./traffic.mappers";

describe("traffic Prediction Mappers", () => {
	const sampleCompanies: CompanyDto[] = [
		{ id: 1, name: "Telecom Co", code: "TC", company_type: "COLLOCATION" } as any,
		{ id: 2, name: "Infra Co", code: "IC", company_type: "COLLOCATION" } as any,
		{ id: 3, name: "Other Co", code: "OC", company_type: "OTHER" } as any,
	];

	const sampleTrafficRecord: TrafficPredictionYearDto = {
		id: 41,
		service: 8,
		fiscal_year: 1404,
		company_type: "COLLOCATION",
		locations: [
			{
				location: "TEHRAN",
				value_year: "1000",
				value_receive_year: "500",
				income_year: "2000",
				expense_year: "800",
			},
			{
				location: "COUNTY",
				value_year: "600",
				value_receive_year: "300",
				income_year: "1200",
				expense_year: "400",
			},
		],
		q1_percent: 25,
		q2_percent: 25,
		q3_percent: 25,
		q4_percent: 25,
		manual_shares: {
			TEHRAN: {
				value: { 1: 50, 2: 50 },
			},
			// PROVINCE is the old backend key for COUNTY
			PROVINCE: {
				income: { 1: 100 },
			},
		},
		note: "Traffic sample note",
		created_at: "2026-01-01T00:00:00Z",
		updated_at: "2026-01-02T00:00:00Z",
	};

	describe("dtoToTrafficPredictionForm", () => {
		it("maps locations array, companyType, quarters, and handles legacy PROVINCE fallback for COUNTY", () => {
			const form = dtoToTrafficPredictionForm(sampleTrafficRecord);

			expect(form.recordId).toBe(41);
			expect(form.fiscalYear).toBe(1404);
			expect(form.note).toBe("Traffic sample note");
			expect(form.serviceFields?.companyType).toBe("COLLOCATION");

			// Check locations
			expect(form.serviceFields?.locations).toHaveLength(2);
			const tehranLoc = form.serviceFields?.locations.find(l => l.location === "TEHRAN");
			expect(tehranLoc).toMatchObject({
				location: "TEHRAN",
				valueYear: 1000,
				valueReceiveYear: 500,
				incomeYear: 2000,
				expenseYear: 800,
			});

			const countyLoc = form.serviceFields?.locations.find(l => l.location === "COUNTY");
			expect(countyLoc).toMatchObject({
				location: "COUNTY",
				valueYear: 600,
				valueReceiveYear: 300,
				incomeYear: 1200,
				expenseYear: 400,
			});

			// Check manual shares & PROVINCE fallback for COUNTY
			const tehranShares = form.serviceFields?.manualShares.TEHRAN;
			expect(tehranShares?.value.mode).toBe("manual");
			expect(tehranShares?.value.selectedCompanyIds).toEqual([1, 2]);
			expect(tehranShares?.value.shares).toEqual({ 1: 50, 2: 50 });

			const countyShares = form.serviceFields?.manualShares.COUNTY;
			expect(countyShares?.income.mode).toBe("manual");
			expect(countyShares?.income.selectedCompanyIds).toEqual([1]);
			expect(countyShares?.income.shares).toEqual({ 1: 100 });
		});
	});

	describe("trafficPredictionFormToPayload", () => {
		it("converts Form Values to TrafficPredictionPayload with mapped locations and filtered companies", () => {
			const formValues: PredictionFormValues = {
				recordId: 41,
				serviceId: 8,
				serviceCode: "traffic",
				fiscalYear: 1404,
				note: "Submit Traffic",
				serviceFields: {
					companyType: "COLLOCATION",
					locations: [
						{
							location: "TEHRAN",
							valueYear: 1000,
							valueReceiveYear: 500,
							incomeYear: 2000,
							expenseYear: 800,
						},
					],
					q1Percent: 25,
					q2Percent: 25,
					q3Percent: 25,
					q4Percent: 25,
					manualShares: {
						TEHRAN: {
							value: {
								mode: "manual",
								selectedCompanyIds: [1, 2, 3], // 3 has company_type OTHER, so should be filtered!
								shares: { 1: 60, 2: 40, 3: 50 },
							},
							valueReceive: { mode: "auto", selectedCompanyIds: [], shares: {} },
							income: { mode: "auto", selectedCompanyIds: [], shares: {} },
							expense: { mode: "auto", selectedCompanyIds: [], shares: {} },
						},
						COUNTY: {
							value: { mode: "auto", selectedCompanyIds: [], shares: {} },
							valueReceive: { mode: "auto", selectedCompanyIds: [], shares: {} },
							income: { mode: "auto", selectedCompanyIds: [], shares: {} },
							expense: { mode: "auto", selectedCompanyIds: [], shares: {} },
						},
					},
				},
			};

			const payload = trafficPredictionFormToPayload(formValues, sampleCompanies);

			expect(payload.service).toBe(8);
			expect(payload.fiscal_year).toBe(1404);
			expect(payload.company_type).toBe("COLLOCATION");
			expect(payload.locations).toEqual([
				{
					location: "TEHRAN",
					value_year: 1000,
					value_receive_year: 500,
					income_year: 2000,
					expense_year: 800,
				},
			]);

			// Check manual shares for TEHRAN (Company 3 excluded because company_type is OTHER)
			expect(payload.manual_shares.TEHRAN).toEqual({
				value: { 1: 60, 2: 40 },
			});
			// COUNTY was not in locations, so not included
			expect(payload.manual_shares.COUNTY).toBeUndefined();
		});
	});

	describe("findTrafficPredictionBySelection", () => {
		const records: TrafficPredictionYearDto[] = [
			{ ...sampleTrafficRecord, id: 1, fiscal_year: 1404, company_type: "COLLOCATION" },
			{ ...sampleTrafficRecord, id: 2, fiscal_year: 1405, company_type: "COLLOCATION" },
		];

		it("matches record by fiscal year and company type", () => {
			expect(findTrafficPredictionBySelection(records, 1404, { companyType: "COLLOCATION" })?.id).toBe(1);
			expect(findTrafficPredictionBySelection(records, 1405, { companyType: "COLLOCATION" })?.id).toBe(2);
		});

		it("returns null when no match or inputs missing", () => {
			expect(findTrafficPredictionBySelection(records, 1406, { companyType: "COLLOCATION" })).toBeNull();
			expect(findTrafficPredictionBySelection(records, null, { companyType: "COLLOCATION" })).toBeNull();
			expect(findTrafficPredictionBySelection(records, 1404, { companyType: null })).toBeNull();
		});
	});

	describe("trafficPredictionToListRow", () => {
		it("transforms record into PredictionListRow with companyType and locations preview", () => {
			const row = trafficPredictionToListRow(sampleTrafficRecord, {
				serviceId: 8,
				serviceCode: "traffic",
				serviceLabel: "Traffic Service",
			});

			expect(row.id).toBe(41);
			expect(row.serviceId).toBe(8);
			expect(row.serviceCode).toBe("traffic");
			expect(row.companyType).toBe("COLLOCATION");
			expect(row.fiscalYear).toBe(1404);
			expect(row.preview).toContain("COLLOCATION");
			expect(row.preview).toContain("1,000");
			expect(row.raw).toBe(sampleTrafficRecord);
		});
	});
});
