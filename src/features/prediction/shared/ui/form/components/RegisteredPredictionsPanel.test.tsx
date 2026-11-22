import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { predictionServiceRegistry } from "../../../services/registry";
import { RegisteredPredictionsPanel } from "./RegisteredPredictionsPanel";

describe("registeredPredictionsPanel", () => {
	let queryClient: QueryClient;

	const mockRecords = [
		{
			id: 10,
			service: 3,
			fiscal_year: 1404,
			q1_percent: 25,
			q2_percent: 25,
			q3_percent: 25,
			q4_percent: 25,
			note: "Note 1404",
		},
		{
			id: 20,
			service: 3,
			fiscal_year: 1405,
			q1_percent: 30,
			q2_percent: 30,
			q3_percent: 20,
			q4_percent: 20,
			note: "Note 1405",
		},
	];

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: {
				queries: {
					retry: false,
					staleTime: Infinity,
				},
			},
		});

		vi.spyOn(predictionServiceRegistry.openapi!, "fetchYears").mockResolvedValue({
			count: 2,
			next: null,
			previous: null,
			results: mockRecords,
		} as any);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		queryClient.clear();
	});

	function renderPanel(props: Partial<Parameters<typeof RegisteredPredictionsPanel>[0]> = {}) {
		const defaultProps = {
			serviceId: 3,
			serviceCode: "openapi" as const,
			serviceLabel: "OpenAPI",
			onSelect: vi.fn(),
			...props,
		};

		return {
			...render(
				<QueryClientProvider client={queryClient}>
					<RegisteredPredictionsPanel {...defaultProps} />
				</QueryClientProvider>,
			),
			onSelect: defaultProps.onSelect,
		};
	}

	it("renders registered predictions list sorted descending by fiscal year (1405 before 1404)", async () => {
		renderPanel();

		// Wait for query to resolve and cards to render
		await waitFor(() => {
			expect(screen.getByText(/۱۴۰۵/)).toBeInTheDocument();
			expect(screen.getByText(/۱۴۰۴/)).toBeInTheDocument();
		});

		// Check sorting order: 1405 (۱۴۰۵) should appear before 1404 (۱۴۰۴)
		const headers = screen.getAllByText(/پیش\u200Cبینی سال/);
		expect(headers[0]).toHaveTextContent("۱۴۰۵");
		expect(headers[1]).toHaveTextContent("۱۴۰۴");
	});

	it("formats year and numbers using Persian numerals", async () => {
		renderPanel();

		await waitFor(() => {
			expect(screen.getByText(/۱۴۰۵/)).toBeInTheDocument();
		});

		// Expand panel to render children
		const header = screen.getByText(/۱۴۰۵/).closest(".ant-collapse-header");
		expect(header).not.toBeNull();
		fireEvent.click(header!);

		// Persian quarter index and percentages should now be in the document
		await waitFor(() => {
			expect(screen.getAllByText(/کوارتر/)[0]).toBeInTheDocument();
			expect(screen.getAllByText(/۳۰/)[0]).toBeInTheDocument();
		});
	});

	it("highlights currentRecordId by applying rotation style to the chevron icon", async () => {
		const { container } = renderPanel({ currentRecordId: 20 });

		await waitFor(() => {
			expect(screen.getByText(/۱۴۰۵/)).toBeInTheDocument();
		});

		const chevronIcons = container.querySelectorAll(".anticon-down");
		expect(chevronIcons).toHaveLength(2);

		// The first item (1405, id: 20) is current, so it should have rotate-180 class
		expect(chevronIcons[0]).toHaveClass("rotate-180");
		// The second item (1404, id: 10) is not current
		expect(chevronIcons[1]).not.toHaveClass("rotate-180");
	});

	it("calls onSelect with the selected record when an item is clicked", async () => {
		const onSelect = vi.fn();
		renderPanel({ onSelect });

		await waitFor(() => {
			expect(screen.getByText(/۱۴۰۵/)).toBeInTheDocument();
		});

		// Click on 1405 item
		const item1405 = screen.getByText(/۱۴۰۵/).closest(".ant-collapse-header");
		expect(item1405).not.toBeNull();
		fireEvent.click(item1405!);

		expect(onSelect).toHaveBeenCalledWith(
			expect.objectContaining({
				id: 20,
				fiscal_year: 1405,
			}),
		);
	});
});
