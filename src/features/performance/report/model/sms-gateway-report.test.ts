import type { SmsOperatorInvoice } from "#src/features/performance/api/performances.api";
import { dayjs } from "#src/shared/lib/dayjs-jalali";
import { describe, expect, it } from "vitest";
import {
	areTrafficFiltersEqual,
	buildTrafficReportPayload,
	formatInvoiceDifference,
	formatNullableNumber,
	getDifferenceTextType,
	getInvoiceDifference,
	getInvoiceYears,
	getNextFreeOperator,
	getTakenOperators,
	isMonthFullyInvoiced,
	sortOperatorInvoices,
	toOperatorOptions,
	trafficOperatorLabel,
	trafficStatusColor,
} from "./sms-gateway-report";

const invoice = (id: number, sh_year: number, sh_month: number, operator: SmsOperatorInvoice["operator"]): SmsOperatorInvoice => ({ id, sh_year, sh_month, operator, fa_count: 0, en_count: 0, fa_cost: 0, en_cost: 0 });

describe("sms gateway report model", () => {
	it("translates operator codes and builds options list", () => {
		const mockT = ((key: string, options?: { defaultValue: string }) => options?.defaultValue ?? key) as never;
		expect(trafficOperatorLabel(mockT, "MCI")).toBe("MCI");
		expect(toOperatorOptions(mockT, ["MCI", "MTN"])).toEqual([
			{ label: "MCI", value: "MCI" },
			{ label: "MTN", value: "MTN" },
		]);
	});

	it("classifies delivery statuses by substring", () => {
		expect(trafficStatusColor("DELIVRD")).toBe("success");
		expect(trafficStatusColor("DELIVERED")).toBe("success");
		expect(trafficStatusColor("UNDELIV")).toBe("error");
		expect(trafficStatusColor("UNDELIVERED")).toBe("error");
		expect(trafficStatusColor("FAILED")).toBe("error");
		expect(trafficStatusColor("EXPIRED")).toBe("error");
		expect(trafficStatusColor("REJECTED")).toBe("error");
		expect(trafficStatusColor("Pending")).toBe("warning");
		expect(trafficStatusColor("whatever")).toBe("default");
		expect(trafficStatusColor(null)).toBe("default");
		expect(trafficStatusColor(undefined)).toBe("default");
		expect(trafficStatusColor("")).toBe("default");
	});

	it("builds the backend payload with Gregorian dates and numeric ids", () => {
		const payload = buildTrafficReportPayload({ dateFrom: dayjs(new Date(2026, 1, 1)), dateTo: null, companyId: 5, operator: "MCI", deliveryStatusId: 2 });
		expect(payload).toEqual({ date_from: "2026-02-01", date_to: undefined, company_id: 5, operator: "MCI", delivery_status_id: 2 });
	});

	it("compares traffic filters for equality correctly", () => {
		const f1 = { company_id: 1, operator: "MCI" };
		const f2 = { company_id: 1, operator: "MCI" };
		const f3 = { company_id: 2, operator: "MCI" };
		expect(areTrafficFiltersEqual(f1, f2)).toBe(true);
		expect(areTrafficFiltersEqual(f1, f3)).toBe(false);
		expect(areTrafficFiltersEqual(null, null)).toBe(true);
		expect(areTrafficFiltersEqual(f1, null)).toBe(false);
	});

	it("lists years from 1404 to the current Jalali year + 5", () => {
		expect(getInvoiceYears(1405)).toEqual([1404, 1405, 1406, 1407, 1408, 1409, 1410]);
		expect(getInvoiceYears(1398)).toEqual([1404]);
		const current = dayjs().year();
		expect(current).toBeGreaterThanOrEqual(1404);
		expect(current).toBeLessThan(1600);
	});

	it("determines difference text type based on sign", () => {
		expect(getDifferenceTextType(0)).toBe("success");
		expect(getDifferenceTextType(100)).toBe("warning");
		expect(getDifferenceTextType(-50)).toBe("danger");
	});

	it("keeps unregistered invoices as dashes without a fake difference", () => {
		const format = (value: number) => String(value);
		expect(formatNullableNumber(null, format)).toBe("—");
		expect(formatNullableNumber(undefined, format)).toBe("—");
		expect(formatNullableNumber(0, format)).toBe("0");
		expect(getInvoiceDifference(null, 10)).toBeNull();
		expect(getInvoiceDifference(undefined, 10)).toBeNull();
		expect(getInvoiceDifference(10, undefined)).toBe(10);
		expect(formatInvoiceDifference(getInvoiceDifference(null, 10), format)).toBe("—");
		expect(formatInvoiceDifference(getInvoiceDifference(5, 10), format)).toBe("−5");
		expect(formatInvoiceDifference(getInvoiceDifference(12, 10), format)).toBe("+2");
		expect(formatInvoiceDifference(0, format)).toBe("0");
	});

	it("finds taken and next free operators, ignoring the edited record", () => {
		const invoices = [invoice(1, 1405, 1, "MCI"), invoice(2, 1405, 1, "IRANCELL")];
		expect([...getTakenOperators(invoices, 1405, 1)]).toEqual(["MCI", "IRANCELL"]);
		expect([...getTakenOperators(invoices, 1405, 1, 1)]).toEqual(["IRANCELL"]);
		expect(getNextFreeOperator(getTakenOperators(invoices, 1405, 1))).toBe("RIGHTEL");
		expect(getNextFreeOperator(new Set(["MCI", "IRANCELL", "RIGHTEL"]))).toBeUndefined();
	});

	it("checks if a month is fully invoiced", () => {
		const invoices = [
			invoice(1, 1405, 1, "MCI"),
			invoice(2, 1405, 1, "IRANCELL"),
			invoice(3, 1405, 1, "RIGHTEL"),
		];
		expect(isMonthFullyInvoiced(invoices, 1405, 1)).toBe(true);
		expect(isMonthFullyInvoiced(invoices, 1405, 1, 3)).toBe(false);
		expect(isMonthFullyInvoiced(invoices, 1405, 2)).toBe(false);
	});

	it("sorts year/month descending then operator by default, or by the chosen column", () => {
		const invoices = [invoice(1, 1404, 12, "MCI"), invoice(2, 1405, 1, "RIGHTEL"), invoice(3, 1405, 1, "IRANCELL")];
		expect(sortOperatorInvoices(invoices).map(item => item.id)).toEqual([3, 2, 1]);
		expect(sortOperatorInvoices(invoices, { sh_year: "ascend" }).map(item => item.id)).toEqual([1, 3, 2]);
		expect(sortOperatorInvoices(invoices, { operator: "descend" }).map(item => item.id)).toEqual([2, 1, 3]);
	});
});
