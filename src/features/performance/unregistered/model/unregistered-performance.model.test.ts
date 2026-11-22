import { describe, expect, it } from "vitest";
import {
	getUnregisteredPerformanceRowKey,
	isCompanyTypeColumnService,
	isCompanyTypeFilterService,
} from "./unregistered-performance.model";

describe("unregistered-performance.model", () => {
	describe("isCompanyTypeFilterService", () => {
		it("returns true for sms and traffic (case-insensitive and trimmed)", () => {
			expect(isCompanyTypeFilterService("sms")).toBe(true);
			expect(isCompanyTypeFilterService("SMS")).toBe(true);
			expect(isCompanyTypeFilterService("  sms  ")).toBe(true);
			expect(isCompanyTypeFilterService("traffic")).toBe(true);
			expect(isCompanyTypeFilterService("TRAFFIC")).toBe(true);
			expect(isCompanyTypeFilterService(" traffic ")).toBe(true);
		});

		it("returns false for non-filter services, empty, null, or undefined", () => {
			expect(isCompanyTypeFilterService("psp")).toBe(false);
			expect(isCompanyTypeFilterService("openapi")).toBe(false);
			expect(isCompanyTypeFilterService("shahkar")).toBe(false);
			expect(isCompanyTypeFilterService("")).toBe(false);
			expect(isCompanyTypeFilterService(null)).toBe(false);
			expect(isCompanyTypeFilterService(undefined)).toBe(false);
		});
	});

	describe("isCompanyTypeColumnService", () => {
		it("returns true for sms, traffic, and psp (case-insensitive and trimmed)", () => {
			expect(isCompanyTypeColumnService("sms")).toBe(true);
			expect(isCompanyTypeColumnService("traffic")).toBe(true);
			expect(isCompanyTypeColumnService("psp")).toBe(true);
			expect(isCompanyTypeColumnService("PSP")).toBe(true);
			expect(isCompanyTypeColumnService(" psp ")).toBe(true);
		});

		it("returns false for other services, empty, null, or undefined", () => {
			expect(isCompanyTypeColumnService("openapi")).toBe(false);
			expect(isCompanyTypeColumnService("shahkar")).toBe(false);
			expect(isCompanyTypeColumnService("sales-agency")).toBe(false);
			expect(isCompanyTypeColumnService("")).toBe(false);
			expect(isCompanyTypeColumnService(null)).toBe(false);
			expect(isCompanyTypeColumnService(undefined)).toBe(false);
		});
	});

	describe("getUnregisteredPerformanceRowKey", () => {
		const base = { service_id: 1, company_id: 2, sh_year: 1403, sh_month: 5 };

		it("differs between official and unofficial rows", () => {
			expect(getUnregisteredPerformanceRowKey({ ...base, is_official: true }))
				.not
				.toBe(getUnregisteredPerformanceRowKey({ ...base, is_official: false }));
		});

		it("differs between company types", () => {
			expect(getUnregisteredPerformanceRowKey({ ...base, company_type: "INBOUND" }))
				.not
				.toBe(getUnregisteredPerformanceRowKey({ ...base, company_type: "OUTBOUND" }));
		});

		it("generates deterministic key with collocations and handles fallback identifiers", () => {
			const key = getUnregisteredPerformanceRowKey({
				service_code: "traffic",
				company_name: "Test Co",
				sh_year: 1403,
				sh_month: 6,
				company_type: "COLLOCATION",
				is_official: true,
				collocation_mode: "mode_x",
			} as any);

			expect(key).toBe("traffic-Test Co-1403-6-COLLOCATION-true-mode_x");
		});
	});
});
