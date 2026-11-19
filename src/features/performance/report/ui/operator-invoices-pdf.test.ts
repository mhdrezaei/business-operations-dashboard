import type { SmsOperatorInvoiceMonthlyReport } from "#src/features/performance/api/performances.api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openSmsOperatorInvoicesPdfPrint } from "./operator-invoices-pdf";

const mockT = ((key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key) as never;

describe("operator-invoices-pdf.ts", () => {
	let originalOpen: typeof window.open;

	beforeEach(() => {
		originalOpen = window.open;
	});

	afterEach(() => {
		window.open = originalOpen;
	});

	const mockReport: SmsOperatorInvoiceMonthlyReport = {
		job_id: 1,
		status: "SUCCESS",
		sh_year: 1404,
		sh_month: 2,
		operator_totals: [
			{
				operator: "MCI",
				manual_invoice: {
					invoice_registered: true,
					count: 1000,
					cost: 50000,
				},
				internal_system: {
					total: 900,
					cost: 45000,
				},
				gateway_total: 950,
			},
		],
		rows: [
			{
				operator: "MCI",
				language: "FA",
				manual_invoice: {
					invoice_registered: true,
					count: 1000,
					cost: 50000,
				},
				internal_system_total: 900,
				internal_system_cost: 45000,
				gateway_total: 950,
			},
		],
	};

	it("opens print window and renders summary and detail tables", () => {
		const mockWrite = vi.fn();
		const mockClose = vi.fn();
		const mockFocus = vi.fn();
		const mockPrint = vi.fn();

		window.open = vi.fn().mockReturnValue({
			document: {
				open: vi.fn(),
				write: mockWrite,
				close: mockClose,
				fonts: { ready: Promise.resolve() },
			},
			focus: mockFocus,
			print: mockPrint,
		});

		openSmsOperatorInvoicesPdfPrint({
			report: mockReport,
			monthLabel: "اردیبهشت",
			t: mockT,
			operatorName: op => `اپراتور ${op}`,
			formatNumber: val => String(val ?? "-"),
			summaryColumnsState: {
				operator: { show: true },
				difference: { show: true },
			},
			detailColumnsState: {
				operator: { show: true },
				language: { show: true },
			},
		});

		expect(window.open).toHaveBeenCalledWith("", "_blank", "width=1200,height=860");
		expect(mockWrite).toHaveBeenCalledTimes(1);
		const html = mockWrite.mock.calls[0][0];

		expect(html).toContain("اپراتور MCI");
		expect(html).toContain("اردیبهشت 1404");
		expect(html).toContain("+100"); // difference between manual (1000) and internal (900)
	});

	it("throws POPUP_BLOCKED error when window.open returns null", () => {
		window.open = vi.fn().mockReturnValue(null);

		expect(() => {
			openSmsOperatorInvoicesPdfPrint({
				report: mockReport,
				monthLabel: "اردیبهشت",
				t: mockT,
				operatorName: op => String(op),
				formatNumber: val => String(val ?? "-"),
			});
		}).toThrow("POPUP_BLOCKED");
	});
});
