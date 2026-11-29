import type { CompanyProfileFormValues } from "#src/features/company-profile/model/company-profile.form.types.js";
import {
	createInternalProfile,
	deleteInternalProfile,
	getInternalProfile,
	updateInternalProfile,
} from "#src/features/company-profile/api/company-profile.api";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import InternalProfilePanel from "./InternalProfilePanel";
import "#src/locales";

vi.mock("#src/features/company-profile/api/company-profile.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		getInternalProfile: vi.fn(),
		createInternalProfile: vi.fn(),
		updateInternalProfile: vi.fn(),
		deleteInternalProfile: vi.fn(),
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
			<InternalProfilePanel companyId={companyId} />
		</FormProvider>
	);
}

describe("internalProfilePanel", () => {
	const mockInternalData = {
		id: 400,
		company: 10,
		service: 1,
		internal_code: "INT-8899",
		internal_note: "یادداشت بررسی و اعتبارسنجی اولیه",
		info_verification_status: "VERIFIED",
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

	it("renders loading spinner initially while fetching internal profile", () => {
		vi.mocked(getInternalProfile).mockReturnValue(new Promise(() => {}));
		renderPanel();

		expect(document.querySelector(".ant-spin")).toBeInTheDocument();
	});

	it("renders empty form for new profile when getInternalProfile returns null", async () => {
		vi.mocked(getInternalProfile).mockResolvedValue(null as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByPlaceholderText("کد داخلی")).toBeInTheDocument();
		});

		expect(screen.getByPlaceholderText("کد داخلی")).toHaveValue("");
		expect(screen.getByLabelText("یادداشت داخلی")).toHaveValue("");
		expect(screen.queryByRole("button", { name: "حذف پروفایل" })).not.toBeInTheDocument();
	});

	it("renders populated form when existing profile is loaded", async () => {
		vi.mocked(getInternalProfile).mockResolvedValue(mockInternalData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("INT-8899")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("یادداشت بررسی و اعتبارسنجی اولیه")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "حذف پروفایل" })).toBeInTheDocument();
	});

	it("creates new internal profile on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(getInternalProfile).mockResolvedValue(null as any);
		vi.mocked(createInternalProfile).mockResolvedValue({ ...mockInternalData, id: 401 } as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByPlaceholderText("کد داخلی")).toBeInTheDocument();
		});

		const internalCodeInput = screen.getByPlaceholderText("کد داخلی");
		const internalNoteInput = screen.getByLabelText("یادداشت داخلی");

		await user.type(internalCodeInput, "INT-1000");
		await user.type(internalNoteInput, "توضیحات تکمیلی مدیریت");

		const submitBtn = screen.getByRole("button", { name: "ثبت" });
		expect(submitBtn).toBeEnabled();

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createInternalProfile).toHaveBeenCalledWith(
				expect.objectContaining({
					internal_code: "INT-1000",
					internal_note: "توضیحات تکمیلی مدیریت",
					company: 10,
					service: 1,
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("اطلاعات داخلی ایجاد شد");
		});
	});

	it("updates existing internal profile on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(getInternalProfile).mockResolvedValue(mockInternalData as any);
		vi.mocked(updateInternalProfile).mockResolvedValue({ ...mockInternalData, internal_note: "یادداشت ویرایش‌شده" } as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("یادداشت بررسی و اعتبارسنجی اولیه")).toBeInTheDocument();
		});

		const noteInput = screen.getByDisplayValue("یادداشت بررسی و اعتبارسنجی اولیه");
		await user.clear(noteInput);
		await user.type(noteInput, "یادداشت ویرایش‌شده");

		const submitBtn = screen.getByRole("button", { name: "ثبت" });
		expect(submitBtn).toBeEnabled();

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(updateInternalProfile).toHaveBeenCalledWith(
				400,
				expect.objectContaining({
					internal_note: "یادداشت ویرایش‌شده",
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("اطلاعات داخلی ذخیره شد");
		});
	});

	it("deletes internal profile when confirmed in modal", async () => {
		vi.mocked(getInternalProfile).mockResolvedValue(mockInternalData as any);
		vi.mocked(deleteInternalProfile).mockResolvedValue(undefined as any);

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
			expect(deleteInternalProfile).toHaveBeenCalledWith(400);
			expect(window.$message?.success).toHaveBeenCalledWith("پروفایل داخلی حذف شد");
		});
	});

	it("disables fields and hides submit when user lacks permissions", async () => {
		mockAccessState.canCreate = false;
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		vi.mocked(getInternalProfile).mockResolvedValue(mockInternalData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("INT-8899")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("INT-8899")).toBeDisabled();
		expect(screen.getByDisplayValue("یادداشت بررسی و اعتبارسنجی اولیه")).toBeDisabled();
		expect(screen.queryByRole("button", { name: "ثبت" })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "حذف پروفایل" })).not.toBeInTheDocument();
	});
});
