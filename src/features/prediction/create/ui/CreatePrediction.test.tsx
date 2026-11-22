import type { PredictionListRow } from "../../shared/model/prediction.list.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { predictionServiceRegistry } from "../../shared/services/registry";
import CreatePrediction from "./CreatePrediction";
import { submitPrediction } from "./prediction.submit";

vi.mock("./prediction.submit", () => ({
	submitPrediction: vi.fn(),
}));

vi.mock("#src/hooks", async importOriginal => ({
	...(await importOriginal<any>()),
	useAccess: () => ({
		getPermittedServiceIds: () => [3],
		getPermittedCompanyTypes: () => [],
		hasDomainPermissionByServiceId: () => true,
	}),
}));

describe("createPrediction Page Integration", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, staleTime: Infinity },
			},
		});

		// Mock all registry fetchYears to avoid real HTTP requests
		for (const key of Object.keys(predictionServiceRegistry)) {
			const mod = predictionServiceRegistry[key as keyof typeof predictionServiceRegistry];
			if (mod?.fetchYears) {
				vi.spyOn(mod, "fetchYears").mockResolvedValue({
					count: 0,
					next: null,
					previous: null,
					results: [],
				} as any);
			}
		}

		// Seed services
		queryClient.setQueryData(["common", "services"], {
			results: [
				{ id: 3, name: "OpenAPI Service", code: "openapi" },
			],
		});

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

	const sampleEditRow: PredictionListRow = {
		id: 77,
		serviceId: 3,
		serviceCode: "openapi",
		serviceLabel: "OpenAPI Service",
		fiscalYear: 1405,
		preview: "Preview",
		note: "Pre-filled Edit Note",
		createdAt: "2026-01-01T00:00:00Z",
		updatedAt: "2026-01-02T00:00:00Z",
		raw: {
			id: 77,
			service: 3,
			fiscal_year: 1405,
			openapi_model: "LEGACY",
			note: "Pre-filled Edit Note",
			q1_percent: 25,
			q2_percent: 25,
			q3_percent: 25,
			q4_percent: 25,
			bill_inquiry_value_year: "100.00",
			bill_inquiry_income_year: "200.00",
			bill_inquiry_expense_year: "50.00",
			receipt_register_value_year: "300.00",
			receipt_register_income_year: "400.00",
			receipt_register_expense_year: "80.00",
			manual_shares: {},
		},
	};

	it("loads initial values in Edit mode when location.state has editPrediction", async () => {
		render(
			<QueryClientProvider client={queryClient}>
				<MemoryRouter
					initialEntries={[
						{
							pathname: "/predictions/new",
							state: { editPrediction: sampleEditRow },
						},
					]}
				>
					<CreatePrediction />
				</MemoryRouter>
			</QueryClientProvider>,
		);

		await waitFor(() => {
			// Title should be edit title
			expect(screen.getByText(i18next.t("prediction.titles.edit"))).toBeInTheDocument();
		});

		// Check pre-filled note
		const noteInput = screen.getByPlaceholderText(i18next.t("prediction.placeholders.note"));
		expect(noteInput).toHaveValue("Pre-filled Edit Note");
	});

	it("submits prediction and displays success message based on submitMode", async () => {
		vi.mocked(submitPrediction).mockResolvedValue({ id: 101 } as any);

		render(
			<QueryClientProvider client={queryClient}>
				<MemoryRouter
					initialEntries={[
						{
							pathname: "/predictions/new",
							state: { editPrediction: sampleEditRow },
						},
					]}
				>
					<CreatePrediction />
				</MemoryRouter>
			</QueryClientProvider>,
		);

		await waitFor(() => {
			expect(screen.getByText(i18next.t("prediction.titles.edit"))).toBeInTheDocument();
		});

		// Change note to make form dirty / meaningful change
		const noteInput = screen.getByPlaceholderText(i18next.t("prediction.placeholders.note"));
		fireEvent.pointerDown(noteInput);
		fireEvent.change(noteInput, { target: { value: "Updated Edit Note" } });

		// Trigger submit
		const submitButton = screen.getByText(i18next.t("prediction.actions.submit"));
		fireEvent.click(submitButton);

		await waitFor(() => {
			expect(submitPrediction).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalled();
		});
	});
});
