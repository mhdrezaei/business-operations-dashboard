import type { PerformanceListRow } from "../model/performance.list.types";
import { fetchUnregisteredPerformanceList } from "#src/features/performance/api/performances.api";
import { servicesQuery } from "#src/features/performance/shared/queries/performance.queries";
import { useAccess } from "#src/hooks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { unregisteredCompaniesQuery } from "../queries/unregistered-companies.queries";
import UnregisteredPerformanceListPage from "./UnregisteredPerformanceListPage";
import "#src/locales";

const { tableState, mockNavigate } = vi.hoisted(() => ({
	tableState: {
		data: [] as PerformanceListRow[],
		columns: [] as any[],
		lastRequest: null as null | ((params: any, sort: any) => Promise<any>),
	},
	mockNavigate: vi.fn(),
}));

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

vi.mock("react-router", async () => {
	const actual = await vi.importActual<any>("react-router");
	return {
		...actual,
		useNavigate: () => mockNavigate,
	};
});

vi.mock("#src/hooks", () => ({
	useAccess: vi.fn(),
}));

vi.mock("#src/features/performance/api/performances.api", () => ({
	fetchUnregisteredPerformanceList: vi.fn(),
}));

vi.mock("#src/features/performance/shared/queries/performance.queries", () => ({
	servicesQuery: vi.fn(),
}));

vi.mock("../queries/unregistered-companies.queries", () => ({
	unregisteredCompaniesQuery: vi.fn(),
}));

vi.mock("#src/components", () => ({
	BasicContent: ({ children, className }: any) => <div className={className}>{children}</div>,
	BasicButton: ({ children, onClick, disabled, title, icon, ...props }: any) => (
		<button type="button" onClick={onClick} disabled={disabled} title={title} {...props}>
			{icon}
			{children}
		</button>
	),
	BasicTable: ({ columns, toolBarRender, headerTitle, tableTitle, request }: any) => {
		tableState.columns = columns;
		tableState.lastRequest = request;
		const toolBarItems = toolBarRender ? toolBarRender() : [];

		return (
			<div data-testid="basic-table">
				<div data-testid="header-title">{headerTitle}</div>
				<div data-testid="table-title">{tableTitle}</div>
				<div data-testid="toolbar-items">{toolBarItems}</div>
				<table>
					<thead>
						<tr>
							{columns?.map((c: any, i: number) => (
								<th key={c.key || c.dataIndex || i}>{c.title}</th>
							))}
						</tr>
					</thead>
					<tbody>
						{tableState.data.map((record: any, index: number) => (
							<tr key={index} data-testid={`row-${index}`}>
								{columns?.map((c: any, colIdx: number) => (
									<td key={c.key || c.dataIndex || colIdx}>
										{c.render ? c.render(record[c.dataIndex], record, index, {}) : record[c.dataIndex]}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		);
	},
}));

describe("unregisteredPerformanceListPage", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		vi.clearAllMocks();
		tableState.data = [];
		tableState.columns = [];
		tableState.lastRequest = null;

		queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, staleTime: Infinity },
			},
		});

		window.$message = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
			loading: vi.fn(),
		} as any;

		vi.mocked(servicesQuery).mockReturnValue({
			queryKey: ["test-services"],
			queryFn: () => Promise.resolve({
				results: [
					{ id: 1, name: "پیامک", code: "sms" },
					{ id: 2, name: "ترافیک", code: "traffic" },
					{ id: 3, name: "اوپن‌ای‌پی‌آی", code: "openapi" },
				],
			}),
		} as any);

		vi.mocked(unregisteredCompaniesQuery).mockReturnValue({
			queryKey: ["test-unregistered-companies"],
			queryFn: () => Promise.resolve({
				results: [
					{ id: 10, name: "شرکت تست", type: "CP" },
				],
			}),
		} as any);
	});

	function renderComponent() {
		return render(
			<ConfigProvider direction="rtl">
				<App>
					<QueryClientProvider client={queryClient}>
						<MemoryRouter>
							<UnregisteredPerformanceListPage />
						</MemoryRouter>
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders the table and header title", async () => {
		vi.mocked(useAccess).mockReturnValue({
			getPermittedServiceIds: () => [1, 2, 3],
			getPermittedCompanyTypes: () => [{ key: "CP", value: "CP" }],
			hasDomainPermissionByServiceId: () => false,
		} as any);

		renderComponent();

		expect(screen.getByTestId("basic-table")).toBeInTheDocument();
		expect(screen.getByTestId("header-title")).toBeInTheDocument();
	});

	describe("toolbar create button", () => {
		it("does not render Add button when user lacks create permission or no single service selected", () => {
			vi.mocked(useAccess).mockReturnValue({
				getPermittedServiceIds: () => [1],
				getPermittedCompanyTypes: () => [{ key: "CP", value: "CP" }],
				hasDomainPermissionByServiceId: () => false,
			} as any);

			renderComponent();

			const toolbar = screen.getByTestId("toolbar-items");
			expect(toolbar.children.length).toBe(0);
		});

		it("navigates to /performances/new when Add button is clicked with single service selected", async () => {
			vi.mocked(useAccess).mockReturnValue({
				getPermittedServiceIds: () => [1],
				getPermittedCompanyTypes: () => [{ key: "CP", value: "CP" }],
				hasDomainPermissionByServiceId: (domain: string, action: string) => action === "create",
			} as any);

			renderComponent();

			await waitFor(() => {
				expect(tableState.columns.length).toBeGreaterThan(0);
			});

			act(() => {
				const serviceIdsCol = tableState.columns.find((c: any) => c.dataIndex === "service_ids");
				serviceIdsCol?.fieldProps?.onChange?.(["1"]);
			});

			await waitFor(() => {
				const addButton = screen.getByRole("button", { name: /افزودن|add/i });
				expect(addButton).toBeInTheDocument();
				fireEvent.click(addButton);
			});

			expect(mockNavigate).toHaveBeenCalledWith("/performances/new");
		});
	});

	describe("table request handler", () => {
		it("returns empty data when no services are selected", async () => {
			vi.mocked(useAccess).mockReturnValue({
				getPermittedServiceIds: () => [1, 2],
				getPermittedCompanyTypes: () => [{ key: "CP", value: "CP" }],
				hasDomainPermissionByServiceId: () => true,
			} as any);

			renderComponent();

			expect(tableState.lastRequest).toBeDefined();
			const result = await tableState.lastRequest!({ current: 1, pageSize: 10, service_ids: [] }, {});
			expect(result).toEqual({ data: [], total: 0, success: true });
			expect(fetchUnregisteredPerformanceList).not.toHaveBeenCalled();
		});

		it("calls fetchUnregisteredPerformanceList with normalized params and returns results", async () => {
			vi.mocked(useAccess).mockReturnValue({
				getPermittedServiceIds: () => [1],
				getPermittedCompanyTypes: () => [{ key: "CP", value: "CP" }],
				hasDomainPermissionByServiceId: () => true,
			} as any);

			vi.mocked(fetchUnregisteredPerformanceList).mockResolvedValue({
				count: 2,
				results: [
					{
						service_id: 1,
						service_code: "sms",
						company_id: 10,
						company_name: "شرکت اول",
						company_type: "CP",
						sh_year: 1404,
						sh_month: 2,
					},
					{
						service_id: 1,
						service_code: "sms",
						company_id: 11,
						company_name: "شرکت دوم",
						company_type: "COLLOCATION",
						collocation_mode: "modeA",
						sh_year: 1404,
						sh_month: 2,
					},
				],
			} as any);

			renderComponent();

			await waitFor(() => {
				expect(tableState.columns.length).toBeGreaterThan(0);
			});

			act(() => {
				const serviceIdsCol = tableState.columns.find((c: any) => c.dataIndex === "service_ids");
				serviceIdsCol?.fieldProps?.onChange?.(["1"]);
			});

			let result: any;
			await act(async () => {
				result = await tableState.lastRequest!(
					{ current: 2, pageSize: 20, service_ids: ["1"], company_ids: ["10"], company_type: ["CP", "COLLOCATION"], sh_years: [1403, 1404], sh_months: [1, 12] },
					{ sh_year: "ascend" },
				);
			});

			expect(fetchUnregisteredPerformanceList).toHaveBeenCalledWith(
				expect.objectContaining({
					page: 2,
					page_size: 20,
					service_ids: "1",
					company_ids: "10",
					company_type: "CP,COLLOCATION",
					sh_years: "1403,1404",
					sh_months: "1,12",
				}),
			);
			expect(result.data).toHaveLength(2);
			expect(result.total).toBe(2);
			expect(screen.getByTestId("table-title").textContent).toContain("(2)");
		});
	});

	describe("row action button & registration navigation", () => {
		it("renders action button and navigates to /performances/new with preset on click", async () => {
			vi.mocked(useAccess).mockReturnValue({
				getPermittedServiceIds: () => [1],
				getPermittedCompanyTypes: () => [{ key: "CP", value: "CP" }],
				hasDomainPermissionByServiceId: () => true,
			} as any);

			tableState.data = [
				{
					service: 1,
					service_id: 1,
					service_code: "sms",
					company: 10,
					company_id: 10,
					company_type: "CP",
					sales_agent: 5,
					sales_agent_id: 5,
					sh_year: 1404,
					sh_month: 3,
				} as any,
			];

			renderComponent();

			await waitFor(() => {
				expect(screen.getByTestId("row-0")).toBeInTheDocument();
			});

			const actionButton = screen.getByRole("button");
			fireEvent.click(actionButton);

			expect(mockNavigate).toHaveBeenCalledWith(
				expect.objectContaining({
					pathname: "/performances/new",
					search: expect.stringContaining("source=unregistered"),
				}),
				expect.objectContaining({
					state: expect.objectContaining({
						unregisteredPreset: expect.objectContaining({
							serviceId: 1,
							companyId: 10,
							year: 1404,
							month: 3,
						}),
					}),
				}),
			);
		});

		it("shows error notification when record data is incomplete for registration", async () => {
			vi.mocked(useAccess).mockReturnValue({
				getPermittedServiceIds: () => [1],
				getPermittedCompanyTypes: () => [{ key: "CP", value: "CP" }],
				hasDomainPermissionByServiceId: () => true,
			} as any);

			// Missing month
			tableState.data = [
				{
					service_id: 1,
					service_code: "sms",
					company_id: 10,
					company_type: "CP",
					sh_year: 1404,
					sh_month: undefined,
				} as any,
			];

			renderComponent();

			await waitFor(() => {
				expect(screen.getByTestId("row-0")).toBeInTheDocument();
			});

			const actionButton = screen.getByRole("button");
			fireEvent.click(actionButton);

			expect(mockNavigate).not.toHaveBeenCalled();
			expect(window.$message?.error).toHaveBeenCalled();
		});

		it("does not render action button if user lacks permission for that row", async () => {
			vi.mocked(useAccess).mockReturnValue({
				getPermittedServiceIds: () => [1],
				getPermittedCompanyTypes: () => [],
				hasDomainPermissionByServiceId: () => false,
			} as any);

			tableState.data = [
				{
					service_id: 1,
					service_code: "sms",
					company_id: 10,
					sh_year: 1404,
					sh_month: 3,
				} as any,
			];

			renderComponent();

			await waitFor(() => {
				expect(screen.getByTestId("row-0")).toBeInTheDocument();
			});

			expect(screen.queryByRole("button")).not.toBeInTheDocument();
		});
	});
});
