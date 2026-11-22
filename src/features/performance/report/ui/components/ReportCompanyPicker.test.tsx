import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReportCompanyPicker } from "./ReportCompanyPicker";

describe("reportCompanyPicker", () => {
	const mockOptions = [
		{ label: "شرکت اول", value: 1 },
		{ label: "شرکت دوم", value: 2 },
		{ label: "شرکت سوم", value: 3 },
	];

	it("renders company options and handles selection", () => {
		const handleChange = vi.fn();
		render(
			<ReportCompanyPicker
				options={mockOptions}
				selectedCompanyIds={[1]}
				onChange={handleChange}
			/>,
		);

		expect(screen.getByText("شرکت اول")).toBeInTheDocument();
		expect(screen.getByText("شرکت دوم")).toBeInTheDocument();
		expect(screen.getByText("شرکت سوم")).toBeInTheDocument();

		// Click on company 2 to toggle it on
		const checkboxes = screen.getAllByRole("checkbox");
		// First checkbox is select-all, then each company
		fireEvent.click(checkboxes[2]); // company 2
		expect(handleChange).toHaveBeenCalledWith([1, 2]);
	});

	it("handles select all companies toggle", () => {
		const handleChange = vi.fn();
		render(
			<ReportCompanyPicker
				options={mockOptions}
				selectedCompanyIds={[]}
				onChange={handleChange}
			/>,
		);

		const selectAllCheckbox = screen.getAllByRole("checkbox")[0];
		fireEvent.click(selectAllCheckbox);
		expect(handleChange).toHaveBeenCalledWith([1, 2, 3]);
	});

	it("filters companies via search input", () => {
		render(
			<ReportCompanyPicker
				options={mockOptions}
				selectedCompanyIds={[]}
				onChange={vi.fn()}
			/>,
		);

		const searchInput = screen.getByRole("textbox");
		fireEvent.change(searchInput, { target: { value: "دوم" } });

		expect(screen.queryByText("شرکت اول")).not.toBeInTheDocument();
		expect(screen.getByText("شرکت دوم")).toBeInTheDocument();
		expect(screen.queryByText("شرکت سوم")).not.toBeInTheDocument();
	});

	it("displays loading state", () => {
		render(
			<ReportCompanyPicker
				options={[]}
				selectedCompanyIds={[]}
				loading={true}
				onChange={vi.fn()}
			/>,
		);

		expect(screen.getByText(/در حال دریافت لیست شرکت\u200Cها/)).toBeInTheDocument();
	});

	it("displays disabled state placeholder", () => {
		render(
			<ReportCompanyPicker
				options={[]}
				selectedCompanyIds={[]}
				disabled={true}
				onChange={vi.fn()}
			/>,
		);

		expect(screen.getByText(/ابتدا فیلترهای دوره گزارش را کامل کنید/)).toBeInTheDocument();
	});

	it("collapses and expands on toggle click", () => {
		render(
			<ReportCompanyPicker
				options={mockOptions}
				selectedCompanyIds={[]}
				onChange={vi.fn()}
			/>,
		);

		const toggleButton = screen.getByLabelText(/بستن لیست شرکت\u200Cها/);
		fireEvent.click(toggleButton);

		const content = document.getElementById("report-company-picker-content");
		expect(content).toHaveAttribute("hidden");
	});
});
