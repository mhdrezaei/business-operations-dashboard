import { listSmsGatewayCustomers } from "#src/features/company-profile/sections/sms-gateway/api/sms-gateway.api";
import { fetchSmsGatewayDeliveryStatuses, fetchSmsOperatorInvoices } from "#src/features/performance/api/performances.api";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	smsGatewayDeliveryStatusesQuery,
	smsGatewayMappedCompaniesQuery,
	smsOperatorInvoicesQuery,
	smsOperatorInvoicesQueryKey,
} from "./sms-gateway.queries";

vi.mock("#src/features/company-profile/sections/sms-gateway/api/sms-gateway.api", () => ({
	listSmsGatewayCustomers: vi.fn(),
}));

vi.mock("#src/features/performance/api/performances.api", () => ({
	fetchSmsGatewayDeliveryStatuses: vi.fn(),
	fetchSmsOperatorInvoices: vi.fn(),
}));

describe("sms-gateway.queries", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("smsGatewayMappedCompaniesQuery", () => {
		it("provides the expected queryKey and staleTime", () => {
			const query = smsGatewayMappedCompaniesQuery();
			expect(query.queryKey).toEqual(["sms-gateway", "customers", "mapped-companies"]);
			expect(query.staleTime).toBe(5 * 60 * 1000);
		});

		it("filters unmapped customers and deduplicates mapped companies in queryFn", async () => {
			const mockCustomers = [
				{ id: 1, is_mapped: true, mapped_company_id: 10, mapped_company_name: "Company A" },
				{ id: 2, is_mapped: false, mapped_company_id: 10, mapped_company_name: "Ignored" },
				{ id: 3, is_mapped: true, mapped_company_id: null, mapped_company_name: "No ID" },
				{ id: 4, is_mapped: true, mapped_company_id: 20, mapped_company_name: null },
				{ id: 5, is_mapped: true, mapped_company_id: 10, mapped_company_name: "Duplicate Company A" },
			] as never[];

			vi.mocked(listSmsGatewayCustomers).mockResolvedValueOnce(mockCustomers);

			const query = smsGatewayMappedCompaniesQuery();
			const result = await (query.queryFn as () => Promise<unknown>)();

			expect(listSmsGatewayCustomers).toHaveBeenCalledTimes(1);
			expect(result).toEqual([
				{ value: 10, label: "Duplicate Company A" },
				{ value: 20, label: "#20" },
			]);
		});
	});

	describe("smsGatewayDeliveryStatusesQuery", () => {
		it("provides the expected queryKey and staleTime", () => {
			const query = smsGatewayDeliveryStatusesQuery();
			expect(query.queryKey).toEqual(["sms-gateway", "delivery-statuses"]);
			expect(query.staleTime).toBe(5 * 60 * 1000);
		});

		it("transforms delivery statuses into value/label options in queryFn", async () => {
			const mockStatuses = [
				{ id: 1, value: "DELIVRD" },
				{ id: 2, value: "UNDELIV" },
			] as never[];

			vi.mocked(fetchSmsGatewayDeliveryStatuses).mockResolvedValueOnce(mockStatuses);

			const query = smsGatewayDeliveryStatusesQuery();
			const result = await (query.queryFn as () => Promise<unknown>)();

			expect(fetchSmsGatewayDeliveryStatuses).toHaveBeenCalledTimes(1);
			expect(result).toEqual([
				{ value: 1, label: "DELIVRD" },
				{ value: 2, label: "UNDELIV" },
			]);
		});
	});

	describe("smsOperatorInvoicesQuery", () => {
		it("configures the query with smsOperatorInvoicesQueryKey and fetchSmsOperatorInvoices", async () => {
			const query = smsOperatorInvoicesQuery();
			expect(query.queryKey).toEqual(smsOperatorInvoicesQueryKey);
			expect(query.queryFn).toBe(fetchSmsOperatorInvoices);
		});
	});
});
