import type { CompanyProfileFormValues } from "#src/features/company-profile/model/company-profile.form.types.js";
import {
	createFinanceProfile,
	deleteFinanceProfile,
	getFinanceProfile,
	updateFinanceProfile,
} from "#src/features/company-profile/api/company-profile.api";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FinanceProfilePanel from "./FinanceProfilePanel";
import "#src/locales";

vi.mock("#src/features/company-profile/api/company-profile.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		getFinanceProfile: vi.fn(),
		createFinanceProfile: vi.fn(),
		updateFinanceProfile: vi.fn(),
		deleteFinanceProfile: vi.fn(),
	};
});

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

function PanelTestHarness({ companyId = 10 }: { companyId?: number }) {
	const methods = useForm<CompanyProfileFormValues>({
		defaultValues: {
			companyId,
			serviceId: 1,
			companyType: "CP",
			colocationMode: "PARTNER",
			companyProfile: null,
		},
	});

	return (
		<FormProvider {...methods}>
			<FinanceProfilePanel companyId={companyId} />
		</FormProvider>
	);
}

describe("financeProfilePanel", () => {
	const mockFinanceData = {
		id: 300,
		company: 10,
		service: 1,
		economic_code: "411111111111",
		tax_file_number: "TFN-12345",
		tax_office: "اداره مالیات شمیرانات",
		vat_status: "SUBJECT",
		financial_commitment_cap: "5000000000",
		settlement_term: "CASH",
	};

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
	});

	function renderPanel(companyId = 10) {
		return render(
			<ConfigProvider>
				<App>
					<PanelTestHarness companyId={companyId} />
				</App>
			</ConfigProvider>,
		);
	}

	it("renders loading spinner initially while fetching finance profile", () => {
		vi.mocked(getFinanceProfile).mockReturnValue(new Promise(() => {}));
		renderPanel();

		expect(document.querySelector(".ant-spin")).toBeInTheDocument();
	});

	it("renders empty form for new profile when getFinanceProfile returns null", async () => {
		vi.mocked(getFinanceProfile).mockResolvedValue(null as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByPlaceholderText("کد اقتصادی")).toBeInTheDocument();
		});

		expect(screen.getByPlaceholderText("کد اقتصادی")).toHaveValue("");
		expect(screen.getByPlaceholderText("شماره پرونده مالیاتی")).toHaveValue("");
		expect(screen.queryByRole("button", { name: "حذف پروفایل" })).not.toBeInTheDocument();
	});

	it("renders populated form when existing profile is loaded", async () => {
		vi.mocked(getFinanceProfile).mockResolvedValue(mockFinanceData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("411111111111")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("TFN-12345")).toBeInTheDocument();
		expect(screen.getByDisplayValue("اداره مالیات شمیرانات")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "حذف پروفایل" })).toBeInTheDocument();
	});

	it("creates new finance profile on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(getFinanceProfile).mockResolvedValue(null as any);
		vi.mocked(createFinanceProfile).mockResolvedValue({ ...mockFinanceData, id: 301 } as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByPlaceholderText("کد اقتصادی")).toBeInTheDocument();
		});

		const economicCodeInput = screen.getByPlaceholderText("کد اقتصادی");
		const taxFileInput = screen.getByPlaceholderText("شماره پرونده مالیاتی");

		await user.type(economicCodeInput, "412222222222");
		await user.type(taxFileInput, "TFN-99999");

		const submitBtn = screen.getByRole("button", { name: "ثبت" });
		expect(submitBtn).toBeEnabled();

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createFinanceProfile).toHaveBeenCalledWith(
				expect.objectContaining({
					economic_code: "412222222222",
					tax_file_number: "TFN-99999",
					company: 10,
					service: 1,
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("اطلاعات مالی ایجاد شد");
		});
	});

	it("updates existing finance profile on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(getFinanceProfile).mockResolvedValue(mockFinanceData as any);
		vi.mocked(updateFinanceProfile).mockResolvedValue({ ...mockFinanceData, tax_office: "اداره مالیات مرکز" } as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("اداره مالیات شمیرانات")).toBeInTheDocument();
		});

		const taxOfficeInput = screen.getByDisplayValue("اداره مالیات شمیرانات");
		await user.clear(taxOfficeInput);
		await user.type(taxOfficeInput, "اداره مالیات مرکز");

		const submitBtn = screen.getByRole("button", { name: "ثبت" });
		expect(submitBtn).toBeEnabled();

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(updateFinanceProfile).toHaveBeenCalledWith(
				300,
				expect.objectContaining({
					tax_office: "اداره مالیات مرکز",
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("اطلاعات مالی ذخیره شد");
		});
	});

	it("deletes finance profile when confirmed in modal", async () => {
		vi.mocked(getFinanceProfile).mockResolvedValue(mockFinanceData as any);
		vi.mocked(deleteFinanceProfile).mockResolvedValue(undefined as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByRole("button", { name: "حذف پروفایل" })).toBeInTheDocument();
		});

		const deleteBtn = screen.getByRole("button", { name: "حذف پروفایل" });
		fireEvent.click(deleteBtn);

		await waitFor(() => {
			expect(screen.getByText("حذف پروفایل", { selector: ".ant-modal-title" })).toBeInTheDocument();
		});

		const confirmBtns = screen.getAllByRole("button", { name: "حذف پروفایل" });
		const dialogConfirmBtn = confirmBtns[confirmBtns.length - 1];
		fireEvent.click(dialogConfirmBtn);

		await waitFor(() => {
			expect(deleteFinanceProfile).toHaveBeenCalledWith(300);
			expect(window.$message?.success).toHaveBeenCalledWith("پروفایل مالی حذف شد");
		});
	});

	it("disables fields and hides submit when user lacks permissions", async () => {
		mockAccessState.canCreate = false;
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		vi.mocked(getFinanceProfile).mockResolvedValue(mockFinanceData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("411111111111")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("411111111111")).toBeDisabled();
		expect(screen.getByDisplayValue("TFN-12345")).toBeDisabled();
		expect(screen.queryByRole("button", { name: "ثبت" })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "حذف پروفایل" })).not.toBeInTheDocument();
	});
});
