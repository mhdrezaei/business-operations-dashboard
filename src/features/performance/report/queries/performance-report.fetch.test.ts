import type {
	OperatorGovernmentReportQuery,
	PerformanceReportQuery,
} from "#src/features/performance/api/performances.api";
import {
	fetchOperatorGovernmentReport,
	fetchPerformanceReport,
	fetchPerformanceReportFinanceDepartment,
} from "#src/features/performance/api/performances.api";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchReportPage } from "./performance-report.fetch";

type FinanceDepartmentResponse = Awaited<ReturnType<typeof fetchPerformanceReportFinanceDepartment>>;
type PerformanceResponse = Awaited<ReturnType<typeof fetchPerformanceReport>>;
type OperatorGovernmentResponse = Awaited<ReturnType<typeof fetchOperatorGovernmentReport>>;

vi.mock("#src/features/performance/api/performances.api", () => ({
	fetchPerformanceReport: vi.fn(),
	fetchPerformanceReportFinanceDepartment: vi.fn(),
	fetchOperatorGovernmentReport: vi.fn(),
}));

describe("fetchReportPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("kind: finance", () => {
		it("calls fetchPerformanceReportFinanceDepartment and transforms response", async () => {
			const mockQuery: PerformanceReportQuery = {
				service_id: 1,
				service_code: "sms",
				sh_periods: "1404-5",
				page: 1,
				page_size: 20,
				total: true,
			};

			const mockApiResponse = {
				count: 1,
				results: [
					{
						service_id: 1,
						service_code: "sms",
						company_id: 10,
						company_name: "Test Co",
						total_value: 500,
						total_income_government: 150,
						total_profit: 50,
						price_government: 0.3,
						price_profit: 0.1,
						channels: [
							{ operator: "MCI", language: "FA", value: 500, price: 0.6, income_operator: 300 },
						],
					},
				],
				totals: {
					total_value: 500,
					total_income_operator: 300,
					total_income_government: 150,
					total_profit: 50,
					total_income: 500,
				},
			} as unknown as FinanceDepartmentResponse;

			vi.mocked(fetchPerformanceReportFinanceDepartment).mockResolvedValueOnce(mockApiResponse);

			const result = await fetchReportPage({ kind: "finance", query: mockQuery });

			expect(fetchPerformanceReportFinanceDepartment).toHaveBeenCalledWith(mockQuery);
			expect(result.count).toBe(1);
			expect(result.rows).toHaveLength(3); // 1 channel + 1 government + 1 profit
			expect(result.rows.map(r => r.row_type)).toEqual(["operator", "government", "profit"]);
			expect(result.summary).toMatchObject({
				value: 500,
				income_financial: 500,
				total_income_operator: 300,
				total_income_government: 150,
				total_profit: 50,
			});
			expect(result.totalsRows).toHaveLength(1);
		});
	});

	describe("kind: operator-government", () => {
		it("calls fetchOperatorGovernmentReport and handles Shamsi periods", async () => {
			const mockQuery: OperatorGovernmentReportQuery = {
				service_id: 2,
				mode: "operators",
				sh_periods: "1404-4,1404-5",
				page: 1,
				page_size: 20,
				total: true,
			};

			const mockApiResponse = {
				count: 2,
				results: [
					{ service_id: 2, operator: "MCI", value: 100 },
					{ service_id: 2, operator: "IRANCELL", value: 200 },
				],
				totals: { value: 300 },
			} as unknown as OperatorGovernmentResponse;

			vi.mocked(fetchOperatorGovernmentReport).mockResolvedValueOnce(mockApiResponse);

			const result = await fetchReportPage({ kind: "operator-government", query: mockQuery });

			expect(fetchOperatorGovernmentReport).toHaveBeenCalledWith(mockQuery);
			expect(result.count).toBe(2);
			expect(result.summary).toBeNull();
			// Sequential IDs should be added
			expect(result.rows).toEqual([
				{ id: 1, service_id: 2, operator: "MCI", value: 100 },
				{ id: 2, service_id: 2, operator: "IRANCELL", value: 200 },
			]);
			expect(result.totalsRows).toEqual([{ value: 300 }]);
		});

		it("normalizes fiscal periods for operator-government rows and totals", async () => {
			const mockQuery: OperatorGovernmentReportQuery = {
				service_id: 2,
				mode: "operators",
				fiscal_periods: "1403-10",
				page: 1,
				page_size: 20,
				total: true,
			};

			const mockApiResponse = {
				count: 1,
				results: [
					{ service_id: 2, sh_year: 1404, sh_month: 1, fiscal_year: 1403, fiscal_month: 10, value: 50 },
				],
				totals: { sh_year: 1404, sh_month: 1, fiscal_year: 1403, fiscal_month: 10, value: 50 },
			} as unknown as OperatorGovernmentResponse;

			vi.mocked(fetchOperatorGovernmentReport).mockResolvedValueOnce(mockApiResponse);

			const result = await fetchReportPage({ kind: "operator-government", query: mockQuery });

			expect(result.rows[0]).toMatchObject({
				id: 1,
				sh_year: 1403,
				sh_month: 10,
				sh_year_shamsi: 1404,
			});
			expect(result.totalsRows[0]).toMatchObject({
				sh_year: 1403,
				sh_month: 10,
				sh_year_shamsi: 1404,
			});
		});
	});

	describe("kind: performance (default)", () => {
		it("calls fetchPerformanceReport and formats results with single-unit totals", async () => {
			const mockQuery: PerformanceReportQuery = {
				service_id: 3,
				service_code: "traffic",
				sh_periods: "1404-5",
				page: 1,
				page_size: 20,
				total: true,
			};

			const mockApiResponse = {
				count: 1,
				results: [
					{
						id: 1,
						service_id: 3,
						service_code: "traffic",
						company_id: 5,
						company_name: "ISP 1",
						sh_year: 1404,
						sh_month: 5,
						operation_type: "",
						value: 1000,
						income_financial: 20000,
						expense_financial: 10000,
						profit_financial: 10000,
					},
				],
				totals: {
					value: 1000,
					income_financial: 20000,
					expense_financial: 10000,
					profit_financial: 10000,
				},
			} as unknown as PerformanceResponse;

			vi.mocked(fetchPerformanceReport).mockResolvedValueOnce(mockApiResponse);

			const result = await fetchReportPage({ kind: "performance", query: mockQuery });

			expect(fetchPerformanceReport).toHaveBeenCalledWith(mockQuery);
			expect(result.count).toBe(1);
			expect(result.rows).toEqual(mockApiResponse.results);
			expect(result.summary).toEqual(mockApiResponse.totals);
			expect(result.totalsRows).toEqual([mockApiResponse.totals]);
		});

		it("summarizes multi-unit traffic totals correctly", async () => {
			const mockQuery: PerformanceReportQuery = {
				service_id: 3,
				service_code: "traffic",
				sh_periods: "1404-5",
				page: 1,
				page_size: 20,
				total: true,
			};

			const mockApiResponse = {
				count: 2,
				results: [],
				totals: {
					"GB/month": { value: 50, income_financial: 500 },
					"Mbps": { value: 100, income_financial: 1000 },
				},
			} as never;

			vi.mocked(fetchPerformanceReport).mockResolvedValueOnce(mockApiResponse);

			const result = await fetchReportPage({ kind: "performance", query: mockQuery });

			expect(result.summary).toMatchObject({
				value: 0,
				income_financial: 1500,
				value_by_unit: [
					{ contract_unit: "GB/month", value: 50, income_financial: 500 },
					{ contract_unit: "Mbps", value: 100, income_financial: 1000 },
				],
			});
			expect(result.totalsRows).toEqual([
				{ contract_unit: "GB/month", value: 50, income_financial: 500 },
				{ contract_unit: "Mbps", value: 100, income_financial: 1000 },
			]);
		});
	});

	it("propagates errors from the underlying API call", async () => {
		const mockQuery: PerformanceReportQuery = {
			service_id: 1,
			service_code: "sms",
			sh_periods: "1404-1",
			page: 1,
			page_size: 20,
			total: false,
		};

		vi.mocked(fetchPerformanceReport).mockRejectedValueOnce(new Error("Network Error"));

		await expect(fetchReportPage({ kind: "performance", query: mockQuery })).rejects.toThrow("Network Error");
	});
});
