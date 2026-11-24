import type { PerformanceReportPageResult } from "../queries/performance-report.fetch";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { useEffect, useRef, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PerformanceReportPage } from "./PerformanceReportPage";
import "#src/locales";

vi.mock("#src/router/routes", () => ({
	whiteRouteNames: ["/login"],
	accessRoutes: [],
	baseRoutes: [],
}));

vi.mock("#src/router", () => ({
	router: {
		navigate: vi.fn(),
	},
	createRouter: vi.fn(),
}));

vi.mock("#src/store", () => ({
	useUserStore: () => ({ user: { id: 1 } }),
	usePreferencesStore: () => ({}),
	useAccessStore: () => ({}),
}));

vi.mock("react-router", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react-router")>();
	return {
		...actual,
		// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
		useNavigate: () => vi.fn(),
	};
});

vi.mock("#src/hooks", () => ({
	// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
	useAccess: () => ({
		getPermittedServiceIds: () => [1, 2, 3],
		getPermittedCompanyTypes: () => [{ key: "CP", value: "CP" }],
		hasDomainPermissionByServiceId: () => true,
		hasDomainPermission: () => true,
	}),
}));

vi.mock("./export", async (importOriginal) => {
	const actual = await importOriginal<Record<string, unknown>>();
	return {
		...actual,
		downloadPerformanceReportExcel: vi.fn(),
		openPerformanceReportPdfPrint: vi.fn(),
	};
});

const mockReportPageResult: PerformanceReportPageResult = {
	count: 1,
	rows: [
		{
			id: 1,
			service_id: 1,
			service_name: "سرویس اوپن ای‌پی‌آی",
			service_code: "openapi",
			company_id: 10,
			company_name: "شرکت اول",
			company_type: "CP",
			sh_year: 1404,
			sh_month: 1,
			value: 5000,
			income_financial: 100000,
			expense_financial: 40000,
			profit_financial: 60000,
		} as any,
	],
	summary: {
		value: 5000,
		income_financial: 100000,
		expense_financial: 40000,
		profit_financial: 60000,
	} as any,
	totalsRows: [
		{
			company_name: "مجموع",
			value: 5000,
			income_financial: 100000,
			expense_financial: 40000,
			profit_financial: 60000,
		} as any,
	],
};

vi.mock("../queries/performance-report.fetch", () => ({
	fetchReportPage: vi.fn(() => Promise.resolve(mockReportPageResult)),
}));

vi.mock("#src/features/performance/shared/queries/performance.queries", () => ({
	servicesQuery: () => ({
		queryKey: ["report-services"],
		queryFn: () => Promise.resolve({
			results: [
				{ id: 1, name: "سرویس اوپن ای‌پی‌آی", code: "openapi" },
			],
		}),
	}),
	performanceReportAvailabilityQuery: (params: any) => ({
		queryKey: ["report-availability", params],
		enabled: !!params,
		queryFn: () => Promise.resolve({
			service_id: 1,
			service_code: "openapi",
			overall_sms_performance: false,
			periods: ["1404-1"],
			company_ids: [10],
			companies: [{ id: 10, name: "شرکت اول" }],
		}),
	}),
	companiesByServiceQuery: () => ({
		queryKey: ["report-companies"],
		queryFn: () => Promise.resolve({
			results: [
				{ id: 10, name: "شرکت اول", type: "CP" },
			],
		}),
	}),
	smsCommissionAgentsQuery: () => ({
		queryKey: ["report-sms-agents"],
		queryFn: () => Promise.resolve([]),
	}),
}));

vi.mock("#src/components", () => ({
	BasicContent: ({ children, className }: any) => <div className={className}>{children}</div>,
	BasicButton: ({ children, onClick, disabled, ...props }: any) => (
		<button type="button" onClick={onClick} disabled={disabled} {...props}>
			{children}
		</button>
	),
	BasicTable: ({ columns, request, toolBarRender, cardProps, summary, tableExtraRender }: any) => {
		const [data, setData] = useState<any[]>([]);
		const requestRef = useRef(request);
		requestRef.current = request;

		useEffect(() => {
			if (requestRef.current) {
				requestRef.current({ current: 1, pageSize: 20 }).then((res: any) => {
					if (res?.data)
						setData(res.data);
				});
			}
		}, []);

		return (
			<div data-testid="performance-report-table">
				<div data-testid="table-card-title">{cardProps?.title}</div>
				{tableExtraRender ? <div data-testid="table-extra-render">{tableExtraRender()}</div> : null}
				<div data-testid="table-toolbar">{toolBarRender ? toolBarRender() : null}</div>
				<table>
					<thead>
						<tr>
							{columns?.map((col: any) => (
								<th key={col.key || col.dataIndex || col.title}>{col.title}</th>
							))}
						</tr>
					</thead>
					<tbody>
						{data.map((row: any, idx: number) => (
							<tr key={row.id || idx} data-testid={`table-row-${row.id || idx}`}>
								<td>{row.company_name}</td>
							</tr>
						))}
					</tbody>
				</table>
				{summary ? <div data-testid="table-summary">{summary()}</div> : null}
			</div>
		);
	},
}));

function renderPage() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
		},
	});

	return render(
		<ConfigProvider direction="rtl">
			<QueryClientProvider client={queryClient}>
				<PerformanceReportPage />
			</QueryClientProvider>
		</ConfigProvider>,
	);
}

describe("performanceReportPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders main report filters, period picker and table shell", async () => {
		renderPage();

		expect(await screen.findByText(/دوره و بازه گزارش/)).toBeInTheDocument();
		expect(screen.getByTestId("performance-report-table")).toBeInTheDocument();
	});

	it("renders export buttons in the toolbar", async () => {
		renderPage();

		const excelButton = await screen.findByRole("button", { name: /دانلود Excel/i });
		const pdfButton = screen.getByRole("button", { name: /دانلود PDF/i });

		expect(excelButton).toBeInTheDocument();
		expect(pdfButton).toBeInTheDocument();
	});

	it("disables export buttons when no period is selected", async () => {
		renderPage();

		const excelButton = await screen.findByRole("button", { name: /دانلود Excel/i });
		const pdfButton = screen.getByRole("button", { name: /دانلود PDF/i });

		expect(excelButton).toBeDisabled();
		expect(pdfButton).toBeDisabled();
	});

	it("renders company picker and summary cards within the table card header", async () => {
		renderPage();

		expect(await screen.findByLabelText(/^لیست شرکت\u200Cها$/)).toBeInTheDocument();
		expect(screen.getByTestId("table-card-title")).toBeInTheDocument();
	});
});
