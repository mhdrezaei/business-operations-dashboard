import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReportPeriodPicker } from "./ReportPeriodPicker";

describe("reportPeriodPicker", () => {
	const mockYearOptions = [
		{ label: "۱۴۰۴", value: 1404 },
		{ label: "۱۴۰۳", value: 1403 },
	];

	const mockPeriodOptions = [
		{ label: "فروردین ۱۴۰۴", value: "1404-1" },
		{ label: "اردیبهشت ۱۴۰۴", value: "1404-2" },
		{ label: "خرداد ۱۴۰۴", value: "1404-3" },
	];

	const mockPeriodTypeOptions = [
		{ label: "شمسی", value: "sh" },
		{ label: "مالی", value: "fiscal" },
	];

	it("renders period picker and selects an available month", () => {
		const handlePeriodsChange = vi.fn();

		render(
			<ReportPeriodPicker
				yearOptions={mockYearOptions}
				periodOptions={mockPeriodOptions}
				periodTypeOptions={mockPeriodTypeOptions}
				selectedPeriodType="sh"
				selectedPeriods={["1404-1"]}
				defaultDraftYear={1404}
				onPeriodTypeChange={vi.fn()}
				onPeriodsChange={handlePeriodsChange}
			/>,
		);

		// Ordibehesht is month 2, available in 1404
		const ordibeheshtButton = screen.getByText("اردیبهشت");
		fireEvent.click(ordibeheshtButton);

		expect(handlePeriodsChange).toHaveBeenCalledWith(["1404-1", "1404-2"]);
	});

	it("deselects a previously selected month on click", () => {
		const handlePeriodsChange = vi.fn();

		render(
			<ReportPeriodPicker
				yearOptions={mockYearOptions}
				periodOptions={mockPeriodOptions}
				periodTypeOptions={mockPeriodTypeOptions}
				selectedPeriodType="sh"
				selectedPeriods={["1404-1", "1404-2"]}
				defaultDraftYear={1404}
				onPeriodTypeChange={vi.fn()}
				onPeriodsChange={handlePeriodsChange}
			/>,
		);

		const farvardinButton = screen.getByText("فروردین");
		fireEvent.click(farvardinButton);

		expect(handlePeriodsChange).toHaveBeenCalledWith(["1404-2"]);
	});

	it("selects all available months on 'انتخاب همه'", () => {
		const handlePeriodsChange = vi.fn();

		render(
			<ReportPeriodPicker
				yearOptions={mockYearOptions}
				periodOptions={mockPeriodOptions}
				periodTypeOptions={mockPeriodTypeOptions}
				selectedPeriodType="sh"
				selectedPeriods={[]}
				defaultDraftYear={1404}
				onPeriodTypeChange={vi.fn()}
				onPeriodsChange={handlePeriodsChange}
			/>,
		);

		const selectAllButton = screen.getByText(/انتخاب همه/);
		fireEvent.click(selectAllButton);

		expect(handlePeriodsChange).toHaveBeenCalledWith(["1404-1", "1404-2", "1404-3"]);
	});

	it("removes a period from the selected list tag", () => {
		const handlePeriodsChange = vi.fn();

		render(
			<ReportPeriodPicker
				yearOptions={mockYearOptions}
				periodOptions={mockPeriodOptions}
				periodTypeOptions={mockPeriodTypeOptions}
				selectedPeriodType="sh"
				selectedPeriods={["1404-1"]}
				defaultDraftYear={1404}
				onPeriodTypeChange={vi.fn()}
				onPeriodsChange={handlePeriodsChange}
			/>,
		);

		// Tag has a remove button
		const tag = screen.getByLabelText(/حذف دوره فروردین ۱۴۰۴/);
		fireEvent.click(tag);

		expect(handlePeriodsChange).toHaveBeenCalledWith([]);
	});
});
