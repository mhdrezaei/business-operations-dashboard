import type { CompanyProfileFormValues } from "#src/features/company-profile/model/company-profile.form.types.js";
import type { ShareholderDto } from "../model/shareholders.types";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteShareholder, listShareholders } from "../../../api/shareholders.api";
import ShareholdersTable from "./ShareholdersTable";
import "#src/locales";

const mockAccessState = {
	canCreate: true,
	canUpdate: true,
	canDelete: true,
};

vi.mock("#src/hooks", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
		useAccess: () => ({
			hasDomainPermissionByServiceId: (_domain: string, action: string) => {
				if (action === "create")
					return mockAccessState.canCreate;
				if (action === "update")
					return mockAccessState.canUpdate;
				if (action === "delete")
					return mockAccessState.canDelete;
				return true;
			},
		}),
	};
});

vi.mock("../../../api/shareholders.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		listShareholders: vi.fn(),
		deleteShareholder: vi.fn(),
		createShareholder: vi.fn(),
		updateShareholder: vi.fn(),
	};
});

function TableTestHarness({ serviceId = 2, companyId = 15 }: { serviceId?: number, companyId?: number }) {
	const methods = useForm<CompanyProfileFormValues>({
		defaultValues: {
			companyId,
			serviceId,
			companyType: "CP",
			colocationMode: "PARTNER",
			companyProfile: null,
		},
	});

	return (
		<FormProvider {...methods}>
			<ShareholdersTable serviceId={serviceId} companyId={companyId} />
		</FormProvider>
	);
}

describe("shareholdersTable", () => {
	const mockShareholders: ShareholderDto[] = [
		{
			id: 1,
			company: 15,
			service: 2,
			full_name: "شرکت توسعه فناوری نوین",
			national_id: "10100000001",
			ownership_percent: 60,
			note: "سهامدار ممتاز حقوقی",
		},
		{
			id: 2,
			company: 15,
			service: 2,
			full_name: "احمد شریفی",
			national_id: "0012345678",
			ownership_percent: 40,
			note: "سهامدار حقیقی",
		},
	];

	beforeEach(() => {
		vi.clearAllMocks();
		mockAccessState.canCreate = true;
		mockAccessState.canUpdate = true;
		mockAccessState.canDelete = true;

		window.$message = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
			loading: vi.fn(),
		} as any;

		vi.mocked(listShareholders).mockResolvedValue({
			count: mockShareholders.length,
			next: null,
			previous: null,
			results: mockShareholders,
		});
	});

	function renderTable() {
		return render(
			<ConfigProvider>
				<App>
					<TableTestHarness serviceId={2} companyId={15} />
				</App>
			</ConfigProvider>,
		);
	}

	it("renders table header and fetches shareholders list", async () => {
		renderTable();

		expect(screen.getByText("لیست سهامداران")).toBeInTheDocument();

		await waitFor(() => {
			expect(listShareholders).toHaveBeenCalledWith(
				expect.objectContaining({
					company: 15,
					page: 1,
				}),
			);
		});

		// Verify column headers
		expect(screen.getAllByText("نام سهامدار").length).toBeGreaterThan(0);
		expect(screen.getAllByText("شناسه ملی").length).toBeGreaterThan(0);
		expect(screen.getAllByText("درصد مالکیت").length).toBeGreaterThan(0);
		expect(screen.getAllByText("یادداشت").length).toBeGreaterThan(0);
		expect(screen.getAllByText("عملیات").length).toBeGreaterThan(0);

		// Verify rows content
		await waitFor(() => {
			expect(screen.getByText("شرکت توسعه فناوری نوین")).toBeInTheDocument();
			expect(screen.getByText("احمد شریفی")).toBeInTheDocument();
		});

		expect(screen.getByText("10100000001")).toBeInTheDocument();
		expect(screen.getByText("0012345678")).toBeInTheDocument();
		expect(screen.getByText("60")).toBeInTheDocument();
		expect(screen.getByText("40")).toBeInTheDocument();
		expect(screen.getByText("سهامدار ممتاز حقوقی")).toBeInTheDocument();
		expect(screen.getByText("سهامدار حقیقی")).toBeInTheDocument();
	});

	it("renders add button and opens create modal when clicked", async () => {
		renderTable();

		const addBtn = screen.getByRole("button", { name: /افزودن/ });
		expect(addBtn).toBeInTheDocument();

		fireEvent.click(addBtn);

		await waitFor(() => {
			expect(screen.getByText("ثبت سهامدار", { selector: ".ant-modal-title" })).toBeInTheDocument();
		});
	});

	it("opens edit modal with selected shareholder data when edit action is clicked", async () => {
		renderTable();

		await waitFor(() => {
			expect(screen.getByText("شرکت توسعه فناوری نوین")).toBeInTheDocument();
		});

		const editButtons = screen.getAllByRole("button", { name: "ویرایش سهامدار" });
		expect(editButtons.length).toBeGreaterThan(0);

		fireEvent.click(editButtons[0]);

		await waitFor(() => {
			expect(screen.getByText("ویرایش سهامدار", { selector: ".ant-modal-title" })).toBeInTheDocument();
			expect(screen.getByDisplayValue("شرکت توسعه فناوری نوین")).toBeInTheDocument();
			expect(screen.getByDisplayValue("10100000001")).toBeInTheDocument();
			expect(screen.getByDisplayValue("60")).toBeInTheDocument();
		});
	});

	it("deletes a shareholder when confirmed in popconfirm", async () => {
		vi.mocked(deleteShareholder).mockResolvedValue(undefined as any);

		renderTable();

		await waitFor(() => {
			expect(screen.getByText("شرکت توسعه فناوری نوین")).toBeInTheDocument();
		});

		const deleteButtons = screen.getAllByRole("button", { name: "حذف سهامدار" });
		fireEvent.click(deleteButtons[0]);

		// Popconfirm prompt
		await waitFor(() => {
			expect(screen.getByText("حذف شود؟")).toBeInTheDocument();
		});

		const confirmBtn = screen.getByRole("button", { name: "تایید" });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(deleteShareholder).toHaveBeenCalledWith(1);
			expect(window.$message?.success).toHaveBeenCalledWith("حذف شد");
		});
	}, 15000);

	it("hides add button when user lacks create permission", () => {
		mockAccessState.canCreate = false;

		renderTable();

		expect(screen.queryByRole("button", { name: /افزودن/ })).not.toBeInTheDocument();
	});

	it("hides operations column when user lacks both update and delete permissions", async () => {
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		renderTable();

		await waitFor(() => {
			expect(screen.getByText("شرکت توسعه فناوری نوین")).toBeInTheDocument();
		});

		// Operations column should not be rendered
		expect(screen.queryAllByText("عملیات").length).toBe(0);
		expect(screen.queryByRole("button", { name: "ویرایش سهامدار" })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "حذف سهامدار" })).not.toBeInTheDocument();
	});

	it("shows only edit button when user has update permission but lacks delete permission", async () => {
		mockAccessState.canUpdate = true;
		mockAccessState.canDelete = false;

		renderTable();

		await waitFor(() => {
			expect(screen.getByText("شرکت توسعه فناوری نوین")).toBeInTheDocument();
		});

		expect(screen.getAllByText("عملیات").length).toBeGreaterThan(0);
		expect(screen.getAllByRole("button", { name: "ویرایش سهامدار" }).length).toBe(2);
		expect(screen.queryByRole("button", { name: "حذف سهامدار" })).not.toBeInTheDocument();
	});

	it("shows only delete button when user has delete permission but lacks update permission", async () => {
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = true;

		renderTable();

		await waitFor(() => {
			expect(screen.getByText("شرکت توسعه فناوری نوین")).toBeInTheDocument();
		});

		expect(screen.getAllByText("عملیات").length).toBeGreaterThan(0);
		expect(screen.queryByRole("button", { name: "ویرایش سهامدار" })).not.toBeInTheDocument();
		expect(screen.getAllByRole("button", { name: "حذف سهامدار" }).length).toBe(2);
	});
});
