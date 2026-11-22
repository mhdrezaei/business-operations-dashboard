import type { PredictionFormValues } from "../../../model/prediction.form.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { predictionServiceRegistry } from "../../../services/registry";
import { FixedStartSection } from "./FixedStartSection";

vi.mock("#src/hooks", async importOriginal => ({
	...(await importOriginal<any>()),
	useAccess: () => ({
		getPermittedServiceIds: () => [1, 2],
		getPermittedCompanyTypes: () => [{ key: "IPG", value: "IPG" }],
		hasDomainPermissionByServiceId: () => true,
	}),
}));

vi.mock("../../../queries/prediction.queries", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		servicesQuery: vi.fn(() => ({
			queryKey: ["common", "services"],
			queryFn: vi.fn(),
			staleTime: 5 * 60 * 1000,
		})),
	};
});

describe("fixedStartSection (Form Hydration & Service Change)", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, staleTime: Infinity },
			},
		});

		// Default mock for all registry fetchYears to avoid real HTTP requests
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

		// Seed services query
		queryClient.setQueryData(["common", "services"], {
			results: [
				{ id: 1, name: "OpenAPI Service", code: "openapi" },
				{ id: 2, name: "PSP Service", code: "psp" },
			],
		});
	});

	afterEach(() => {
		vi.clearAllMocks();
		queryClient.clear();
	});

	function TestHarness({
		defaultValues,
		onForm,
	}: {
		defaultValues?: Partial<PredictionFormValues>
		onForm?: (form: any) => void
	}) {
		const form = useForm<PredictionFormValues>({
			defaultValues: {
				recordId: null,
				serviceId: 1,
				serviceCode: "openapi",
				fiscalYear: null,
				note: "",
				serviceFields: {
					q1Percent: 25,
					q2Percent: 25,
					q3Percent: 25,
					q4Percent: 25,
					billInquiryValueYear: 100,
				},
				...defaultValues,
			},
			mode: "all",
		});

		onForm?.(form);

		return (
			<QueryClientProvider client={queryClient}>
				<FormProvider {...form}>
					<FixedStartSection />
					<div data-testid="record-id">{String(form.watch("recordId"))}</div>
					<div data-testid="note">{String(form.watch("note"))}</div>
					<div data-testid="service-fields">{JSON.stringify(form.watch("serviceFields"))}</div>
				</FormProvider>
			</QueryClientProvider>
		);
	}

	it("preserves quarter percentages (pickQuarterFields) and resets service fields when serviceId changes", async () => {
		let formInstance: any;
		render(
			<TestHarness
				onForm={(f) => {
					formInstance = f;
				}}
			/>,
		);

		await waitFor(() => {
			expect(screen.getByTestId("service-fields")).toHaveTextContent("billInquiryValueYear");
		});

		// Change service from OpenAPI (1) to PSP (2)
		act(() => {
			formInstance.setValue("serviceId", 2);
		});

		await waitFor(() => {
			const serviceFields = JSON.parse(screen.getByTestId("service-fields").textContent || "{}");
			// OpenAPI specific field is dropped
			expect(serviceFields.billInquiryValueYear).toBeUndefined();
			// Quarter percentages are preserved!
			expect(serviceFields.q1Percent).toBe(25);
			expect(serviceFields.q2Percent).toBe(25);
			expect(serviceFields.q3Percent).toBe(25);
			expect(serviceFields.q4Percent).toBe(25);
		});
	});

	it("automatically hydrates form fields (Auto-hydration) when matching record is found for fiscal year", async () => {
		const mockOpenApiRecord = {
			id: 88,
			service: 1,
			fiscal_year: 1404,
			note: "Hydrated note from API",
			bill_inquiry_value_year: 550,
			q1_percent: 10,
			q2_percent: 20,
			q3_percent: 30,
			q4_percent: 40,
			manual_shares: {},
		};

		vi.spyOn(predictionServiceRegistry.openapi!, "fetchYears").mockResolvedValue({
			count: 1,
			next: null,
			previous: null,
			results: [mockOpenApiRecord],
		} as any);

		let formInstance: any;
		render(
			<TestHarness
				defaultValues={{
					serviceId: 1,
					serviceCode: "openapi",
					fiscalYear: null,
				}}
				onForm={(f) => {
					formInstance = f;
				}}
			/>,
		);

		// Select fiscalYear = 1404
		act(() => {
			formInstance.setValue("fiscalYear", 1404);
		});

		// Should auto-hydrate recordId and note
		await waitFor(() => {
			expect(screen.getByTestId("record-id")).toHaveTextContent("88");
			expect(screen.getByTestId("note")).toHaveTextContent("Hydrated note from API");
			const serviceFields = JSON.parse(screen.getByTestId("service-fields").textContent || "{}");
			expect(serviceFields.q1Percent).toBe(10);
			expect(serviceFields.q2Percent).toBe(20);
			expect(serviceFields.q3Percent).toBe(30);
			expect(serviceFields.q4Percent).toBe(40);
		});
	});
});
