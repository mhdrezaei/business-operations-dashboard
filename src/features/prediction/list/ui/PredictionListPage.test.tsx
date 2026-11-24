import { useAccess } from "#src/hooks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import i18next from "i18next";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deletePrediction } from "../../api/predictions.api";
import { servicesQuery } from "../../shared/queries/prediction.queries";
import { predictionServiceRegistry } from "../../shared/services/registry";
import PredictionListPage from "./PredictionListPage";

vi.mock("#src/hooks", async importOriginal => ({
	...(await importOriginal<any>()),
	useAccess: vi.fn(),
}));

vi.mock("../../api/predictions.api", () => ({
	deletePrediction: vi.fn(),
}));

vi.mock("../../shared/queries/prediction.queries", async importOriginal => ({
	...(await importOriginal<any>()),
	servicesQuery: vi.fn(),
}));

describe("predictionListPage Integration", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, staleTime: Infinity },
			},
		});

		// Mock all registry fetchList to avoid unmocked network calls
		for (const key of Object.keys(predictionServiceRegistry)) {
			const mod = predictionServiceRegistry[key as keyof typeof predictionServiceRegistry];
			if (mod?.fetchList) {
				vi.spyOn(mod, "fetchList").mockResolvedValue({
					count: 0,
					next: null,
					previous: null,
					results: [],
				} as any);
			}
		}

		window.$message = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
			loading: vi.fn(),
		} as any;
	});

	afterEach(() => {
		vi.clearAllMocks();
		queryClient.clear();
	});

	function renderPage() {
		return render(
			<ConfigProvider direction="rtl">
				<App>
					<QueryClientProvider client={queryClient}>
						<MemoryRouter>
							<PredictionListPage />
						</MemoryRouter>
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders filter controls and create button when user has create permission", async () => {
		const mockServices = [
			{ id: 1, name: "OpenAPI Service", code: "openapi" },
			{ id: 2, name: "PSP Service", code: "psp" },
		];

		queryClient.setQueryData(["common", "services"], { results: mockServices });

		vi.mocked(servicesQuery).mockReturnValue({
			queryKey: ["common", "services"],
			queryFn: () => Promise.resolve({ results: mockServices } as any),
			staleTime: Infinity,
		} as any);

		vi.mocked(useAccess).mockReturnValue({
			getPermittedServiceIds: () => [1, 2],
			getPermittedCompanyTypes: () => [{ key: "IPG", value: "IPG" }],
			hasDomainPermissionByServiceId: () => true,
		} as any);

		renderPage();

		await waitFor(() => {
			expect(screen.getByText(i18next.t("common.add"))).toBeInTheDocument();
		});

		expect(screen.getByText(i18next.t("prediction.titles.list"))).toBeInTheDocument();
	});

	it("executes deletePrediction when delete is confirmed in Popconfirm", async () => {
		// Single service enables auto-selection via SingleOptionSync
		const mockSingleService = [
			{ id: 1, name: "OpenAPI Service", code: "openapi" },
		];

		queryClient.setQueryData(["common", "services"], { results: mockSingleService });

		vi.mocked(servicesQuery).mockReturnValue({
			queryKey: ["common", "services"],
			queryFn: () => Promise.resolve({ results: mockSingleService } as any),
			staleTime: Infinity,
		} as any);

		vi.mocked(useAccess).mockReturnValue({
			getPermittedServiceIds: () => [1],
			getPermittedCompanyTypes: () => [],
			hasDomainPermissionByServiceId: () => true,
		} as any);

		const mockListRecord = {
			id: 88,
			service: 1,
			fiscal_year: 1404,
			note: "To be deleted",
			q1_percent: 25,
			q2_percent: 25,
			q3_percent: 25,
			q4_percent: 25,
		};

		vi.spyOn(predictionServiceRegistry.openapi!, "fetchList").mockResolvedValue({
			count: 1,
			next: null,
			previous: null,
			results: [mockListRecord],
		} as any);

		vi.mocked(deletePrediction).mockResolvedValue({ success: true } as any);

		renderPage();

		// Wait for table to load the record
		await waitFor(() => {
			expect(screen.getByText("To be deleted")).toBeInTheDocument();
		});

		// Find delete button
		const deleteButton = screen.getByTitle(i18next.t("common.delete"));
		fireEvent.click(deleteButton);

		// Popconfirm opens, click confirm
		await waitFor(() => {
			expect(screen.getByText(i18next.t("common.confirm"))).toBeInTheDocument();
		});

		const confirmButton = screen.getByText(i18next.t("common.confirm"));
		fireEvent.click(confirmButton);

		await waitFor(() => {
			expect(deletePrediction).toHaveBeenCalledWith("openapi", 88);
			expect(window.$message?.success).toHaveBeenCalledWith(i18next.t("common.deleteSuccess"));
		});
	}, 15000);
});
