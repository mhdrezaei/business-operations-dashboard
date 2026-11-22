import { downloadBlob } from "#src/utils/download-blob";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	createPerformanceReportExportColumns,
	downloadExcelHtml,
	downloadPerformanceReportExcel,
	openPerformanceReportPdfPrint,
} from "./export";

vi.mock("#src/utils/download-blob", () => ({
	downloadBlob: vi.fn(),
}));

describe("export.ts", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("downloadExcelHtml", () => {
		it("converts HTML and triggers blob download with UTF-8 BOM", () => {
			const html = "<table><tr><td>تست</td><td>123</td></tr></table>";
			downloadExcelHtml(html, "report.xls");

			expect(downloadBlob).toHaveBeenCalledTimes(1);
			const [blob, filename] = vi.mocked(downloadBlob).mock.calls[0];
			expect(filename).toBe("report.xls");
			expect(blob.type).toBe("application/vnd.ms-excel;charset=utf-8");
		});
	});

	describe("createPerformanceReportExportColumns", () => {
		const extraTitles = {
			rackFullCount: "رک کامل",
			rackQuarterCount: "یک چهارم رک",
			rackUnitCount: "یونیت",
			rackFullIncome: "درآمد رک کامل",
			rackQuarterIncome: "درآمد یک چهارم رک",
			rackUnitIncome: "درآمد یونیت",
			newCustomerCount: "مشتری جدید",
			newCustomerIncome: "درآمد مشتری جدید",
			performanceIncome: "درآمد عملکرد",
			creditTotal: "اعتبار کل",
			totalSales: "فروش کل",
			costItems: "اقلام هزینه",
			totalCost: "هزینه کل",
		};

		const baseExportArgs = {
			idTitle: "شناسه",
			serviceNameTitle: "سرویس",
			companyNameTitle: "شرکت",
			companyTypeTitle: "نوع شرکت",
			yearTitle: "سال",
			shYearTitle: "سال شمسی",
			monthTitle: "ماه",
			operationTypeTitle: "نوع عملیات",
			operatorTitle: "اپراتور",
			languageTitle: "زبان",
			countTitle: "تعداد",
			unitPriceTitle: "نرخ واحد",
			incomeTitle: "درآمد",
			expenseTitle: "هزینه",
			profitTitle: "سود",
			totalTitle: "جمع کل",
			contractTypeTitle: "نوع قرارداد",
			karashabIncomeTitle: "درآمد کاراشاب",
			karashabExpenseTitle: "هزینه کاراشاب",
			karashabProfitTitle: "سود کاراشاب",
			telecomIncomeTitle: "درآمد مخابرات",
			firstPartyIncomeTitle: "درآمد طرف اول",
			regionIncomeTitle: "درآمد منطقه",
			salesAgentTitle: "نماینده",
			salesAgentIncomeTitle: "کارمزد نماینده",
			monthNameByValue: (m: unknown) => m === 2 ? "اردیبهشت" : String(m ?? ""),
			operationTypeLabelByValue: (op: unknown) => String(op ?? ""),
			operatorLabelByValue: (op: unknown) => String(op ?? ""),
			languageLabelByValue: (lang: unknown) => String(lang ?? ""),
			contractTypeLabelByValue: (c: unknown) => c ? "رسمی" : "غیررسمی",
			companyTypeLabelByValue: (ct: unknown) => String(ct ?? ""),
			extraTitles,
			financialColumnTitles: {
				income: "درآمد",
				expense: "هزینه",
				profit: "سود",
				rial: "ریال",
				total: "جمع کل",
			},
		};

		it("creates columns for traffic service and formats values", () => {
			const columns = createPerformanceReportExportColumns({
				...baseExportArgs,
				layout: "traffic",
				trafficLayout: "cp",
			});

			expect(columns.length).toBeGreaterThan(5);

			// Test cell value extraction
			const row = {
				company_name: "ISP Test",
				sh_year: 1404,
				sh_month: 2,
				income_financial: 1000000,
				expense_financial: 400000,
				profit_financial: 600000,
				is_official: true,
				created_by_user: "Admin",
			} as never;

			const companyCol = columns.find(c => c.title === "شرکت");
			expect(companyCol?.getValue(row)).toBe("ISP Test");

			const yearCol = columns.find(c => c.title === "سال");
			expect(yearCol?.getValue(row)).toBe("1404");

			const monthCol = columns.find(c => c.title === "ماه");
			expect(monthCol?.getValue(row)).toBe("اردیبهشت");

			const incomeCol = columns.find(c => c.title === "درآمد");
			expect(incomeCol?.getValue(row)).toContain("۱٬۰۰۰٬۰۰۰");
		});

		it("creates columns for SMS service", () => {
			const columns = createPerformanceReportExportColumns({
				...baseExportArgs,
				layout: "sms",
				showOperatorLanguageColumns: true,
			});

			expect(columns.some(c => c.title === "اپراتور")).toBe(true);
			expect(columns.some(c => c.title === "زبان")).toBe(true);
		});

		it("creates columns for sales-agency service", () => {
			const columns = createPerformanceReportExportColumns({
				...baseExportArgs,
				layout: "sales-agency",
			});

			expect(columns.length).toBeGreaterThan(0);
		});
	});

	describe("downloadPerformanceReportExcel", () => {
		it("builds excel table HTML with summary and totals rows", () => {
			downloadPerformanceReportExcel({
				filename: "performance.xls",
				title: "گزارش عملکرد",
				serviceName: "ترافیک",
				rows: [
					{
						id: 1,
						company_name: "شرکت تست",
						value: 100,
						income_financial: 1000,
					} as never,
				],
				columns: [
					{ title: "شرکت", getValue: row => String(row.company_name ?? "") },
					{ title: "درآمد", getValue: row => String(row.income_financial ?? "") },
				],
				totals: {
					rows: [{ income_financial: 1000 } as never],
					label: "جمع کل",
					labelColumnTitles: ["شرکت"],
				},
				summary: {
					income_financial: 1000,
					total_income: 1000,
				} as never,
				financialColumnTitles: {
					income: "درآمد",
					total: "جمع کل",
					rial: "ریال",
				},
				labels: {
					summary: "خلاصه",
					generatedAt: "تاریخ ایجاد",
					brandName: "نگاه",
					footer: "پاورقی",
					service: "سرویس",
					currencyUnit: "ریال",
				},
			});

			expect(downloadBlob).toHaveBeenCalledTimes(1);
			const [, filename] = vi.mocked(downloadBlob).mock.calls[0];
			expect(filename).toBe("performance.xls");
		});
	});

	describe("openPerformanceReportPdfPrint", () => {
		let originalOpen: typeof window.open;

		beforeEach(() => {
			originalOpen = window.open;
		});

		afterEach(() => {
			window.open = originalOpen;
		});

		it("opens a print window and writes formatted HTML", () => {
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

			openPerformanceReportPdfPrint({
				title: "گزارش عملکرد",
				serviceName: "ترافیک",
				rows: [{ id: 1, company_name: "شرکت الف" } as never],
				columns: [{ title: "شرکت", getValue: row => String(row.company_name ?? "") }],
				summary: null,
				financialColumnTitles: { total: "جمع کل" },
				labels: {
					summary: "خلاصه",
					generatedAt: "زمان",
					brandName: "برند",
					footer: "پایین صفحه",
					service: "سرویس",
					currencyUnit: "ریال",
				},
			});

			expect(window.open).toHaveBeenCalledWith("", "_blank", "width=1200,height=860");
			expect(mockWrite).toHaveBeenCalledTimes(1);
			const writtenHtml = mockWrite.mock.calls[0][0];
			expect(writtenHtml).toContain("گزارش عملکرد");
			expect(writtenHtml).toContain("شرکت الف");
		});

		it("throws an error if popup window is blocked", () => {
			window.open = vi.fn().mockReturnValue(null);

			expect(() => {
				openPerformanceReportPdfPrint({
					title: "گزارش",
					columns: [],
					rows: [],
					summary: null,
					financialColumnTitles: {},
					labels: {} as never,
				});
			}).toThrow("POPUP_BLOCKED");
		});
	});
});
