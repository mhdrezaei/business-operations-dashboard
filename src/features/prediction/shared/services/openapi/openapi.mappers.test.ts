import type { OpenApiPredictionYearDto } from "../../../api/predictions.api";
import type { PredictionFormValues } from "../../model/prediction.form.types";
import { describe, expect, it } from "vitest";
import {
	dtoToOpenApiPredictionForm,
	findOpenApiPredictionByFiscalYear,
	openApiPredictionFormToPayload,
	openApiPredictionToListRow,
	resolveOpenApiModel,
} from "./openapi.mappers";

const channels = { value: { SMS_MCI_FA: 100 }, income: { SMS_MCI_FA: 100 }, expense: { SMS_MCI_FA: 100 } };

const packageRecord = {
	id: 7,
	service: 3,
	fiscal_year: 1404,
	openapi_model: "PACKAGE",
	bill_inquiry_value_year: "10.00",
	bill_inquiry_income_year: "20.00",
	bill_inquiry_expense_year: "30.00",
	sms_total_value_year: "40.00",
	traffic_total_income_year: "50.00",
	q1_percent: 25,
	q2_percent: 25,
	q3_percent: 25,
	q4_percent: 25,
	manual_shares: { SMS_TOTAL: { value: { 1: 100 } }, TRAFFIC: { income: { 1: 100 } }, channels },
	note: "package note",
	created_at: "2026-01-01T00:00:00Z",
	updated_at: "2026-01-02T00:00:00Z",
} as unknown as OpenApiPredictionYearDto;

const legacyRecord = {
	id: 12,
	service: 3,
	fiscal_year: 1405,
	openapi_model: "LEGACY",
	bill_inquiry_value_year: "100.00",
	bill_inquiry_income_year: "200.00",
	bill_inquiry_expense_year: "50.00",
	receipt_register_value_year: "300.00",
	receipt_register_income_year: "400.00",
	receipt_register_expense_year: "80.00",
	q1_percent: 25,
	q2_percent: 25,
	q3_percent: 25,
	q4_percent: 25,
	manual_shares: {
		BILL_INQUIRY: {
			value: { 101: 60, 102: 40 },
		},
	},
	note: "legacy note",
	created_at: "2026-01-01T00:00:00Z",
	updated_at: "2026-01-02T00:00:00Z",
} as unknown as OpenApiPredictionYearDto;

function toPayload(record: OpenApiPredictionYearDto) {
	const form = dtoToOpenApiPredictionForm(record);
	return openApiPredictionFormToPayload({ ...form, serviceId: record.service } as unknown as PredictionFormValues);
}

describe("openapi PACKAGE prediction mapper", () => {
	it("keeps the PACKAGE model when resolving a stored record", () => {
		expect(resolveOpenApiModel(packageRecord)).toBe("PACKAGE");
		expect(dtoToOpenApiPredictionForm(packageRecord).serviceFields).toMatchObject({ openapiModel: "PACKAGE" });
	});

	it("round-trips without changing the model or losing SMS/traffic totals and channels", () => {
		const payload = toPayload(packageRecord);

		expect(payload).not.toHaveProperty("openapi_model");
		expect(payload).toMatchObject({
			bill_inquiry_value_year: 10,
			sms_total_value_year: "40.00",
			traffic_total_income_year: "50.00",
		});
		expect(payload.manual_shares).toEqual(packageRecord.manual_shares);
	});

	it("still sends the model for LEGACY records", () => {
		expect(toPayload({ ...packageRecord, openapi_model: "LEGACY", manual_shares: {} })).toMatchObject({ openapi_model: "LEGACY" });
	});
});

describe("openapi LEGACY & LEGACY_2 prediction mappers", () => {
	it("maps DTO to Form Values for LEGACY records with operations and direct shares", () => {
		const form = dtoToOpenApiPredictionForm(legacyRecord);

		expect(form.recordId).toBe(12);
		expect(form.fiscalYear).toBe(1405);
		expect(form.note).toBe("legacy note");
		expect(form.serviceFields).toMatchObject({
			openapiModel: "LEGACY",
			billInquiryValueYear: 100,
			billInquiryIncomeYear: 200,
			billInquiryExpenseYear: 50,
			receiptRegisterValueYear: 300,
			receiptRegisterIncomeYear: 400,
			receiptRegisterExpenseYear: 80,
			q1Percent: 25,
			q2Percent: 25,
			q3Percent: 25,
			q4Percent: 25,
		});

		// Check normalized manual shares
		const billInquiryShares = form.serviceFields?.manualShares?.billInquiry?.value;
		expect(billInquiryShares?.mode).toBe("manual");
		expect(billInquiryShares?.selectedCompanyIds).toEqual([101, 102]);
		expect(billInquiryShares?.shares).toEqual({ 101: 60, 102: 40 });
	});

	it("converts Form Values to API Payload for LEGACY records", () => {
		const payload = toPayload(legacyRecord);

		expect(payload.service).toBe(3);
		expect(payload.fiscal_year).toBe(1405);
		expect(payload.openapi_model).toBe("LEGACY");
		expect(payload.bill_inquiry_value_year).toBe(100);
		expect(payload.bill_inquiry_income_year).toBe(200);
		expect(payload.bill_inquiry_expense_year).toBe(50);
		expect(payload.receipt_register_value_year).toBe(300);
		expect(payload.receipt_register_income_year).toBe(400);
		expect(payload.receipt_register_expense_year).toBe(80);
		expect(payload.manual_shares).toEqual({
			BILL_INQUIRY: {
				value: { 101: 60, 102: 40 },
			},
		});
	});

	it("resolves model to LEGACY_2 when manual_shares contains LEGACY_2 operation keys", () => {
		const legacy2Record = {
			openapi_model: null,
			manual_shares: {
				BILL_INQUIRY_MIDTERM: { value: { 1: 100 } },
			},
		};
		expect(resolveOpenApiModel(legacy2Record as any)).toBe("LEGACY_2");
	});
});

describe("findOpenApiPredictionByFiscalYear", () => {
	const records = [
		{ ...legacyRecord, id: 1, fiscal_year: 1404 },
		{ ...legacyRecord, id: 2, fiscal_year: 1405 },
	];

	it("finds the record matching fiscal year", () => {
		expect(findOpenApiPredictionByFiscalYear(records, 1404)?.id).toBe(1);
		expect(findOpenApiPredictionByFiscalYear(records, 1405)?.id).toBe(2);
		expect(findOpenApiPredictionByFiscalYear(records, "1405" as any)?.id).toBe(2);
	});

	it("returns null if not found or if fiscalYear is nullish", () => {
		expect(findOpenApiPredictionByFiscalYear(records, 1406)).toBeNull();
		expect(findOpenApiPredictionByFiscalYear(records, null)).toBeNull();
		expect(findOpenApiPredictionByFiscalYear(records, undefined)).toBeNull();
	});
});

describe("openApiPredictionToListRow", () => {
	it("transforms DTO into PredictionListRow with formatted preview and context", () => {
		const row = openApiPredictionToListRow(legacyRecord, {
			serviceId: 3,
			serviceCode: "openapi",
			serviceLabel: "OpenAPI Service",
		});

		expect(row.id).toBe(12);
		expect(row.serviceId).toBe(3);
		expect(row.serviceCode).toBe("openapi");
		expect(row.serviceLabel).toBe("OpenAPI Service");
		expect(row.fiscalYear).toBe(1405);
		expect(row.note).toBe("legacy note");
		expect(row.preview).toContain("LEGACY");
		expect(row.preview).toContain("100");
		expect(row.preview).toContain("200");
		expect(row.raw).toBe(legacyRecord);
	});
});
