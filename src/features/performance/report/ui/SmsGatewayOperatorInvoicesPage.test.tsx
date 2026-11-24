import type { SmsOperatorInvoice, SmsOperatorInvoiceMonthlyReport } from "#src/features/performance/api/performances.api";
import { fetchLatestSmsOperatorInvoiceMonthlyReport } from "#src/features/performance/api/performances.api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { openSmsOperatorInvoicesPdfPrint } from "./operator-invoices-pdf";
import { SmsGatewayOperatorInvoicesPage } from "./SmsGatewayOperatorInvoicesPage";
import "#src/locales";

vi.mock("#src/router/routes", () => ({
	whiteRouteNames: ["/login"],
	accessRoutes: [],
	baseRoutes: [],
}));

vi.mock("#src/hooks", () => ({
	useAccess: () => ({
		hasDomainPermission: () => true,
	}),
}));

vi.mock("./operator-invoices-pdf", () => ({
	openSmsOperatorInvoicesPdfPrint: vi.fn(),
}));

const mockInvoices: SmsOperatorInvoice[] = [
	{
		id: 1,
		sh_year: 1404,
		sh_month: 1,
		operator: "MCI",
		successful_count: 1000,
		price: 250,
		total_price: 250000,
		invoice_count: 980,
		invoice_price: 245000,
		difference: 5000,
		status: "APPROVED",
	} as SmsOperatorInvoice,
];

const mockReport: SmsOperatorInvoiceMonthlyReport = {
	job_id: 1,
	status: "SUCCESS",
	sh_year: 1404,
	sh_month: 1,
	operator_totals: [
		{
			operator: "MCI",
			system_count: 1000,
			system_total_price: 250000,
			invoice_count: 980,
			invoice_total_price: 245000,
			difference: 5000,
			invoice_registered: true,
		},
	],
	rows: [
		{
			company_name: "Customer A",
			system_count: 1000,
			system_price: 250,
			system_total_price: 250000,
			invoice_count: 980,
			invoice_price: 245,
			invoice_total_price: 245000,
			difference: 5000,
		},
	],
};

vi.mock("#src/features/performance/api/performances.api", () => ({
	fetchSmsOperatorInvoices: vi.fn(() => Promise.resolve(mockInvoices)),
	fetchLatestSmsOperatorInvoiceMonthlyReport: vi.fn(() => Promise.resolve(mockReport)),
	fetchSmsOperatorInvoiceMonthlyReportStatus: vi.fn(() => Promise.resolve(mockReport)),
	createSmsOperatorInvoiceMonthlyReport: vi.fn(() => Promise.resolve(mockReport)),
	createSmsOperatorInvoice: vi.fn(() => Promise.resolve({ id: 2 })),
	updateSmsOperatorInvoice: vi.fn(() => Promise.resolve({ id: 1 })),
	deleteSmsOperatorInvoice: vi.fn(() => Promise.resolve(true)),
}));

vi.mock("#src/features/performance/report/queries/sms-gateway.queries", () => ({
	smsOperatorInvoicesQueryKey: ["sms-operator-invoices"],
	smsOperatorInvoicesQuery: () => ({
		queryKey: ["sms-operator-invoices"],
		queryFn: () => Promise.resolve(mockInvoices),
	}),
}));

vi.mock("#src/components", async (importOriginal) => {
	const actual = await importOriginal<Record<string, unknown>>();
	return {
		...actual,
		BasicTable: ({ columns, dataSource }: any) => (
			<div data-testid="invoices-table">
				<table>
					<thead>
						<tr>
							{columns?.map((col: any) => (
								<th key={col.key || col.dataIndex || col.title}>{col.title}</th>
							))}
						</tr>
					</thead>
					<tbody>
						{(dataSource || mockInvoices).map((row: any) => (
							<tr key={row.id || row.company_name} data-testid={`table-row-${row.id || row.company_name}`}>
								<td>{row.operator || row.company_name}</td>
								<td>{row.difference}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		),
	};
});

function renderPage() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
		},
	});

	return render(
		<ConfigProvider direction="rtl">
			<QueryClientProvider client={queryClient}>
				<SmsGatewayOperatorInvoicesPage />
			</QueryClientProvider>
		</ConfigProvider>,
	);
}

describe("smsGatewayOperatorInvoicesPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders page header and initial controls", async () => {
		renderPage();

		expect(await screen.findByText(/فاکتور ارسالی اپراتورهای پیامک/)).toBeInTheDocument();
		expect(screen.getByText(/ثبت فاکتور ارسالی اپراتور جدید/)).toBeInTheDocument();
	});

	it("renders fetched invoices in table", async () => {
		renderPage();

		await waitFor(() => {
			expect(screen.getByTestId("invoices-table")).toBeInTheDocument();
			expect(screen.getByTestId("table-row-1")).toBeInTheDocument();
		});
	});

	it("loads and displays monthly report data", async () => {
		renderPage();

		await waitFor(() => {
			expect(fetchLatestSmsOperatorInvoiceMonthlyReport).toHaveBeenCalled();
		});

		// Check for PDF print button
		const pdfButton = await screen.findByRole("button", { name: /دانلود PDF/i });
		expect(pdfButton).toBeInTheDocument();

		fireEvent.click(pdfButton);
		expect(openSmsOperatorInvoicesPdfPrint).toHaveBeenCalledWith(
			expect.objectContaining({ report: mockReport }),
		);
	}, 15000);
});
