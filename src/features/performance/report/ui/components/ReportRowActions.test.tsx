import type { PerformanceReportRow } from "../../model/performance.report.types";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReportRowActions } from "./ReportRowActions";

vi.mock("#src/components", () => ({
	BasicButton: ({ children, onClick, disabled, title, icon, ...props }: any) => (
		<button type="button" onClick={onClick} disabled={disabled} title={title} {...props}>
			{icon}
			{children}
		</button>
	),
}));

const mockNavigate = vi.fn();
vi.mock("react-router", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react-router")>();
	return {
		...actual,
		// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
		useNavigate: () => mockNavigate,
	};
});

const mockHasDomainPermission = vi.fn();
vi.mock("#src/hooks", () => ({
	// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
	useAccess: () => ({
		hasDomainPermissionByServiceId: mockHasDomainPermission,
	}),
}));

describe("reportRowActions", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	const validRow: PerformanceReportRow = {
		id: 10,
		service_id: 1,
		service_code: "traffic",
		company_id: 5,
		company_name: "Test ISP",
		company_type: "CP",
		sh_year: 1404,
		sh_month: 5,
		operation_type: "",
	} as PerformanceReportRow;

	it("disables both actions when report is aggregated", () => {
		mockHasDomainPermission.mockReturnValue(true);

		render(
			<ReportRowActions
				row={validRow}
				serviceId={1}
				serviceCode="traffic"
				selectedCompanyType="CP"
				isAggregated={true}
			/>,
		);

		const buttons = screen.getAllByRole("button");
		expect(buttons).toHaveLength(2);
		expect(buttons[0]).toBeDisabled();
		expect(buttons[1]).toBeDisabled();
	});

	it("enables create and edit for editable period when user has permission", () => {
		mockHasDomainPermission.mockReturnValue(true);

		render(
			<ReportRowActions
				row={validRow}
				serviceId={1}
				serviceCode="traffic"
				selectedCompanyType="CP"
				isAggregated={false}
			/>,
		);

		const buttons = screen.getAllByRole("button");
		expect(buttons[0]).not.toBeDisabled();
		expect(buttons[1]).not.toBeDisabled();

		// Click create
		fireEvent.click(buttons[0]);
		expect(mockNavigate).toHaveBeenCalledWith("/performances/new", expect.objectContaining({
			state: expect.objectContaining({
				unregisteredPreset: expect.objectContaining({
					serviceId: 1,
					companyId: 5,
					year: 1404,
					month: 5,
				}),
			}),
		}));

		// Click edit
		fireEvent.click(buttons[1]);
		expect(mockNavigate).toHaveBeenCalledWith("/performances/edit", expect.objectContaining({
			state: expect.objectContaining({
				directEdit: expect.objectContaining({
					serviceId: 1,
					serviceCode: "traffic",
				}),
			}),
		}));
	});

	it("disables edit when period is before 1404/4 cutoff", () => {
		mockHasDomainPermission.mockReturnValue(true);

		const legacyRow: PerformanceReportRow = {
			...validRow,
			sh_year: 1404,
			sh_month: 2,
		};

		render(
			<ReportRowActions
				row={legacyRow}
				serviceId={1}
				serviceCode="traffic"
				selectedCompanyType="CP"
				isAggregated={false}
			/>,
		);

		const buttons = screen.getAllByRole("button");
		expect(buttons[0]).not.toBeDisabled(); // create is enabled
		expect(buttons[1]).toBeDisabled(); // edit is disabled
	});

	it("disables buttons when user lacks permissions", () => {
		mockHasDomainPermission.mockReturnValue(false);

		render(
			<ReportRowActions
				row={validRow}
				serviceId={1}
				serviceCode="traffic"
				selectedCompanyType="CP"
				isAggregated={false}
			/>,
		);

		const buttons = screen.getAllByRole("button");
		expect(buttons[0]).toBeDisabled();
		expect(buttons[1]).toBeDisabled();
	});
});
