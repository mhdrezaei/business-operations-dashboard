import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SmsGatewayTrafficReportPage } from "./SmsGatewayTrafficReportPage";
import "#src/locales";

vi.mock("#src/router/routes", () => ({
	whiteRouteNames: ["/login"],
	accessRoutes: [],
	baseRoutes: [],
}));

const mockSubmit = vi.fn();
const mockChangePage = vi.fn();

let mockJobHookState = {
	state: {
		phase: "idle" as const,
		jobStatus: "PENDING" as const,
		jobId: null as number | null,
		submittedFilters: null,
		result: null as any,
		error: null,
	},
	isLocked: false,
	canSubmit: true,
	page: 1,
	pageSize: 20,
	submit: mockSubmit,
	changePage: mockChangePage,
};

vi.mock("#src/features/performance/report/queries/use-sms-gateway-traffic-report-job", () => ({
	useSmsGatewayTrafficReportJob: () => mockJobHookState,
}));

vi.mock("#src/features/performance/report/queries/sms-gateway.queries", () => ({
	smsGatewayMappedCompaniesQuery: () => ({
		queryKey: ["sms-mapped-companies"],
		queryFn: () => Promise.resolve([
			{ value: 1, label: "Customer 1" },
			{ value: 2, label: "Customer 2" },
		]),
	}),
	smsGatewayDeliveryStatusesQuery: () => ({
		queryKey: ["sms-delivery-statuses"],
		queryFn: () => Promise.resolve([
			{ value: "DELIVRD", label: "تحویل داده شده" },
		]),
	}),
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
				<SmsGatewayTrafficReportPage />
			</QueryClientProvider>
		</ConfigProvider>,
	);
}

describe("smsGatewayTrafficReportPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockJobHookState = {
			state: {
				phase: "idle",
				jobStatus: "PENDING",
				jobId: null,
				submittedFilters: null,
				result: null,
				error: null,
			},
			isLocked: false,
			canSubmit: true,
			page: 1,
			pageSize: 20,
			submit: mockSubmit,
			changePage: mockChangePage,
		};
	});

	it("renders traffic report filters and submit button", () => {
		renderPage();

		expect(screen.getByText(/گزارش ترافیک پیامک Gateway/i)).toBeInTheDocument();
		expect(screen.getByText("فیلترها")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: /اعمال فیلتر/ })).toBeInTheDocument();
	});

	it("shows locked notice alert when job is in running/locked state", () => {
		mockJobHookState.state.phase = "locked";
		mockJobHookState.isLocked = true;

		renderPage();

		expect(screen.getByText(/درخواست قبلی شما هنوز آماده نشده/)).toBeInTheDocument();
	});

	it("displays summary and result cards when job succeeded", () => {
		mockJobHookState.state.phase = "idle";
		mockJobHookState.state.jobStatus = "SUCCESS";
		mockJobHookState.state.result = {
			grand_total: 12000,
			count: 2,
			operator_totals: [
				{ operator: "MCI", total: 8000 },
			],
			status_totals: [
				{ status: "DELIVRD", total: 7500 },
			],
			items: [
				{ company_id: 1, company_name: "Company A", total: 5000 },
			],
		};

		renderPage();

		expect(screen.getByText(/خلاصه گزارش/)).toBeInTheDocument();
		expect(screen.getByText(/مجموع به تفکیک اپراتور/)).toBeInTheDocument();
	});
});
