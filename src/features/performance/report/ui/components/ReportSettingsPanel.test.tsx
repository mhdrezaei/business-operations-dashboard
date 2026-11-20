import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReportSettingsPanel } from "./ReportSettingsPanel";

describe("reportSettingsPanel", () => {
	const financialOptions = [
		{ label: "درآمد", value: "income" },
		{ label: "هزینه", value: "expense" },
		{ label: "سود", value: "profit" },
	];

	const aggregationOptions = [
		{ label: "به تفکیک شرکت", value: "by_company" },
		{ label: "به تفکیک ماه", value: "by_month" },
	];

	const auditOptions = [
		{ label: "کاربر ثبت‌کننده", value: "createdByUser" },
		{ label: "کاربر ویرایش‌کننده", value: "updatedByUser" },
	];

	it("renders 3 settings cards and toggles financial column switch", () => {
		const handleFinancialChange = vi.fn();

		render(
			<ReportSettingsPanel
				financialOptions={financialOptions}
				aggregationOptions={aggregationOptions}
				auditOptions={auditOptions}
				selectedFinancialColumns={["income"]}
				selectedAggregation={[]}
				selectedAuditColumns={[]}
				onFinancialColumnsChange={handleFinancialChange}
				onAggregationChange={vi.fn()}
				onAuditColumnsChange={vi.fn()}
			/>,
		);

		expect(screen.getByText("نمایش ستون‌های مالی")).toBeInTheDocument();
		expect(screen.getByText("جمع تجمیعی")).toBeInTheDocument();
		expect(screen.getByText("نمایش ستون‌های ثبت و ویرایش")).toBeInTheDocument();

		// Toggle expense switch
		const expenseSwitch = screen.getByRole("switch", { name: "هزینه" });
		fireEvent.click(expenseSwitch);

		expect(handleFinancialChange).toHaveBeenCalledWith(["income", "expense"]);
	});

	it("toggles aggregation option", () => {
		const handleAggregationChange = vi.fn();

		render(
			<ReportSettingsPanel
				financialOptions={financialOptions}
				aggregationOptions={aggregationOptions}
				auditOptions={auditOptions}
				selectedFinancialColumns={[]}
				selectedAggregation={["by_company"]}
				selectedAuditColumns={[]}
				onFinancialColumnsChange={vi.fn()}
				onAggregationChange={handleAggregationChange}
				onAuditColumnsChange={vi.fn()}
			/>,
		);

		const companySwitch = screen.getByRole("switch", { name: "به تفکیک شرکت" });
		fireEvent.click(companySwitch);

		expect(handleAggregationChange).toHaveBeenCalledWith([]);
	});

	it("disables audit switches when auditDisabled is true", () => {
		render(
			<ReportSettingsPanel
				financialOptions={financialOptions}
				aggregationOptions={aggregationOptions}
				auditOptions={auditOptions}
				selectedFinancialColumns={[]}
				selectedAggregation={[]}
				selectedAuditColumns={[]}
				auditDisabled={true}
				onFinancialColumnsChange={vi.fn()}
				onAggregationChange={vi.fn()}
				onAuditColumnsChange={vi.fn()}
			/>,
		);

		const createdBySwitch = screen.getByRole("switch", { name: "کاربر ثبت‌کننده" });
		expect(createdBySwitch).toBeDisabled();
	});
});
