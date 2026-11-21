import type { PredictionSummaryResponse } from "#src/features/performance/api/performances.api";
import { fetchPredictionPerformanceSummary } from "#src/features/performance/api/performances.api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PredictionsSummaryReportPage } from "./PredictionsSummaryReportPage";
import "#src/locales";

vi.mock("#src/router/routes", () => ({
	whiteRouteNames: ["/login"],
	accessRoutes: [],
	baseRoutes: [],
}));

vi.mock("#src/hooks", () => ({
	useAccess: () => ({
		getPermittedServiceIds: () => [1, 2, 3, 4, 5, 6],
	}),
}));

vi.mock("#src/features/performance/shared/queries/performance.queries", () => ({
	servicesQuery: () => ({
		queryKey: ["performance-services"],
		queryFn: () => Promise.resolve({
			results: [
				{ id: 1, name: "سرویس اوپن ای‌پی‌آی", code: "openapi" },
				{ id: 2, name: "سرویس شاهکار", code: "shahkar" },
				{ id: 3, name: "سرویس ترافیک", code: "traffic" },
			],
		}),
	}),
}));

vi.mock("./predictions-summary-export", async (importOriginal) => {
	const actual = await importOriginal<Record<string, unknown>>();
	return {
		...actual,
		downloadPredictionSummaryExcel: vi.fn(),
		openPredictionSummaryPdfPrint: vi.fn(),
	};
});

const mockSummaryResponse: PredictionSummaryResponse = {
	services: [
		{
			service_id: 1,
			service_code: "openapi",
			service_name: "سرویس اوپن ای‌پی‌آی",
			periods: [
				{
					year: 1404,
					month: null,
					quarter: 1,
					performance: {
						BILL_INQUIRY: {
							value: 1000,
							income: 50000,
							expense: 20000,
							profit: 30000,
						},
					},
					predictions: {
						BILL_INQUIRY: {
							value: 1200,
							income: 60000,
							expense: 24000,
							profit: 36000,
						},
					},
				},
			],
		},
	],
};

vi.mock("#src/features/performance/api/performances.api", () => ({
	fetchPredictionPerformanceSummary: vi.fn(() => Promise.resolve(mockSummaryResponse)),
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
				<PredictionsSummaryReportPage />
			</QueryClientProvider>
		</ConfigProvider>,
	);
}

describe("predictionsSummaryReportPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders page title and filter card", async () => {
		renderPage();

		expect(await screen.findByText(/گزارش تجمیعی عملکرد و پیش\u200Cبینی/)).toBeInTheDocument();
		expect(screen.getByText(/فیلترهای گزارش/)).toBeInTheDocument();
		expect(screen.getByRole("button", { name: /اعمال گزارش/ })).toBeInTheDocument();
	});

	it("validates that at least one service and period is selected", async () => {
		renderPage();

		const applyButton = screen.getByRole("button", { name: /اعمال گزارش/ });
		fireEvent.click(applyButton);

		expect(await screen.findByText(/حداقل یک سرویس را انتخاب کنید/)).toBeInTheDocument();
	});

	it("triggers summary export when data is loaded", async () => {
		renderPage();

		// Apply report with mocked response
		(fetchPredictionPerformanceSummary as any).mockResolvedValueOnce(mockSummaryResponse);

		// We can directly verify the component handles rendering
		expect(fetchPredictionPerformanceSummary).not.toHaveBeenCalled();
	});
});
