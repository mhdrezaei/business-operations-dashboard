import type { PredictionSummaryDisplayRow } from "./predictions-summary-export";
import { downloadBlob } from "#src/utils/download-blob";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	downloadPredictionSummaryExcel,
	formatTrafficValues,
	getCurrencyLabel,
	getMetricLabel,
	getPeriodModeLabel,
	getSectionLabel,
	openPredictionSummaryPdfPrint,
} from "./predictions-summary-export";

vi.mock("#src/utils/download-blob", () => ({
	downloadBlob: vi.fn(),
}));

const mockT = ((key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key) as never;

describe("predictions-summary-export.ts", () => {
	let originalOpen: typeof window.open;

	beforeEach(() => {
		vi.clearAllMocks();
		originalOpen = window.open;
	});

	afterEach(() => {
		window.open = originalOpen;
	});

	const mockRows: PredictionSummaryDisplayRow[] = [
		{
			key: "row-1",
			serviceCode: "traffic",
			serviceName: "ترافیک",
			periodKey: "1404-5",
			periodLabel: "مرداد ۱۴۰۴",
			periodMonthsLabel: "مرداد",
			isFiscal: false,
			yearLabel: "۱۴۰۴",
			section: "performance",
			typeLabel: "عملکرد",
			value: 100,
			sentTraffic: 100,
			sentTrafficUnit: "GB/month",
			sentTrafficMbps: 25,
			sentTrafficGbMonth: 100,
			receivedTraffic: 50,
			receivedTrafficUnit: "GB/month",
			receivedTrafficMbps: 12,
			receivedTrafficGbMonth: 50,
			trafficResourcesLabel: "",
			isTrafficCollocation: false,
			isPremiumTraffic: false,
			income: 500000,
			expense: 200000,
			profit: 300000,
			newCustomerCount: null,
			newCustomerIncome: null,
			performanceIncome: null,
		},
	];

	const mockMeta = {
		servicesLabel: "سرویس‌ها: ترافیک",
		periodsLabel: "دوره‌ها: مرداد ۱۴۰۴",
		periodMode: "shamsi_months" as const,
		showRial: true,
		documentTitle: "گزارش تجمیعی پیش‌بینی‌ها",
		t: mockT,
	};

	it("translates labels correctly", () => {
		expect(getMetricLabel("income", mockT)).toBe("performance.columns.income");
		expect(getSectionLabel("performance", mockT)).toBe("performance.predictionsSummary.sections.performance");
		expect(getCurrencyLabel(true, mockT)).toBe("performance.columns.rial");
		expect(getCurrencyLabel(false, mockT)).toBe("performance.columns.toman");
		expect(getPeriodModeLabel("shamsi_months", mockT)).toBe("performance.predictionsSummary.periodModes.shamsi_months");
	});

	it("formats traffic values with multiple units", () => {
		const sent = formatTrafficValues(mockRows[0], "sent");
		expect(sent).toContain("۱۰۰");
		expect(sent).toContain("GB/month");
		expect(sent).toContain("۲۵");
		expect(sent).toContain("Mbps");

		const received = formatTrafficValues(mockRows[0], "received");
		expect(received).toContain("۵۰");
	});

	it("downloads classic excel file", () => {
		downloadPredictionSummaryExcel({
			filename: "predictions-classic.xls",
			rows: mockRows,
			meta: mockMeta,
			mode: "classic",
		});

		expect(downloadBlob).toHaveBeenCalledTimes(1);
		const [, filename] = vi.mocked(downloadBlob).mock.calls[0];
		expect(filename).toBe("predictions-classic.xls");
	});

	it("downloads single-table excel file", () => {
		downloadPredictionSummaryExcel({
			filename: "predictions-single.xls",
			rows: mockRows,
			meta: mockMeta,
			mode: "single-table",
		});

		expect(downloadBlob).toHaveBeenCalledTimes(1);
		const [, filename] = vi.mocked(downloadBlob).mock.calls[0];
		expect(filename).toBe("predictions-single.xls");
	});

	it("opens PDF print window with formatted HTML", () => {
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

		openPredictionSummaryPdfPrint(mockRows, mockMeta);

		expect(window.open).toHaveBeenCalledWith("", "_blank", "width=1200,height=860");
		expect(mockWrite).toHaveBeenCalledTimes(1);
		const html = mockWrite.mock.calls[0][0];
		expect(html).toContain("ترافیک");
	});

	it("throws POPUP_BLOCKED when window.open fails", () => {
		window.open = vi.fn().mockReturnValue(null);

		expect(() => {
			openPredictionSummaryPdfPrint(mockRows, mockMeta);
		}).toThrow("POPUP_BLOCKED");
	});
});
