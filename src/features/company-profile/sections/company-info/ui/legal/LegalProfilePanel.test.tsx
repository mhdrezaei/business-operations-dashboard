import type { CompanyProfileFormValues } from "#src/features/company-profile/model/company-profile.form.types.js";
import {
	createLegalProfile,
	deleteLegalProfile,
	getLegalProfile,
	updateLegalProfile,
} from "#src/features/company-profile/api/company-profile.api";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LegalProfilePanel from "./LegalProfilePanel";
import "#src/locales";

vi.mock("#src/features/company-profile/api/company-profile.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		getLegalProfile: vi.fn(),
		createLegalProfile: vi.fn(),
		updateLegalProfile: vi.fn(),
		deleteLegalProfile: vi.fn(),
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
			<LegalProfilePanel companyId={companyId} />
		</FormProvider>
	);
}

describe("legalProfilePanel", () => {
	const mockLegalData = {
		id: 200,
		company: 10,
		service: 1,
		national_id: "10101010101",
		tax_national_id: "99887766554",
		legal_person_type: "PRIVATE_JOINT_STOCK",
		registration_number: "54321",
		tax_registration_number: "TRN-9988",
		registration_place: "تهران",
		registration_date: "1400/01/15",
		official_gazette_number: "12345",
		official_gazette_date: "1400/02/01",
		branch_code: "100",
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

	it("renders loading spinner initially while fetching legal profile", () => {
		vi.mocked(getLegalProfile).mockReturnValue(new Promise(() => {}));
		renderPanel();

		expect(document.querySelector(".ant-spin")).toBeInTheDocument();
	});

	it("renders empty form for new profile when getLegalProfile returns null", async () => {
		vi.mocked(getLegalProfile).mockResolvedValue(null as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByPlaceholderText("شناسه ملی")).toBeInTheDocument();
		});

		expect(screen.getByPlaceholderText("شناسه ملی")).toHaveValue("");
		expect(screen.getByPlaceholderText("شماره ثبت")).toHaveValue("");
		expect(screen.queryByRole("button", { name: "حذف پروفایل" })).not.toBeInTheDocument();
	});

	it("renders populated form when existing profile is loaded", async () => {
		vi.mocked(getLegalProfile).mockResolvedValue(mockLegalData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("10101010101")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("54321")).toBeInTheDocument();
		expect(screen.getByDisplayValue("تهران")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "حذف پروفایل" })).toBeInTheDocument();
	});

	it("creates new legal profile on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(getLegalProfile).mockResolvedValue(null as any);
		vi.mocked(createLegalProfile).mockResolvedValue({ ...mockLegalData, id: 201 } as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByPlaceholderText("شناسه ملی")).toBeInTheDocument();
		});

		const nationalIdInput = screen.getByPlaceholderText("شناسه ملی");
		const regNumberInput = screen.getByPlaceholderText("شماره ثبت");

		await user.type(nationalIdInput, "14001234567");
		await user.type(regNumberInput, "65432");

		const submitBtn = screen.getByRole("button", { name: "ثبت" });
		expect(submitBtn).toBeEnabled();

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createLegalProfile).toHaveBeenCalledWith(
				expect.objectContaining({
					national_id: "14001234567",
					registration_number: "65432",
					company: 10,
					service: 1,
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("اطلاعات حقوقی ایجاد شد");
		});
	});

	it("updates existing legal profile on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(getLegalProfile).mockResolvedValue(mockLegalData as any);
		vi.mocked(updateLegalProfile).mockResolvedValue({ ...mockLegalData, registration_place: "اصفهان" } as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("تهران")).toBeInTheDocument();
		});

		const regPlaceInput = screen.getByDisplayValue("تهران");
		await user.clear(regPlaceInput);
		await user.type(regPlaceInput, "اصفهان");

		const submitBtn = screen.getByRole("button", { name: "ثبت" });
		expect(submitBtn).toBeEnabled();

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(updateLegalProfile).toHaveBeenCalledWith(
				200,
				expect.objectContaining({
					registration_place: "اصفهان",
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("اطلاعات حقوقی ذخیره شد");
		});
	});

	it("deletes legal profile when confirmed in modal", async () => {
		vi.mocked(getLegalProfile).mockResolvedValue(mockLegalData as any);
		vi.mocked(deleteLegalProfile).mockResolvedValue(undefined as any);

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
			expect(deleteLegalProfile).toHaveBeenCalledWith(200);
			expect(window.$message?.success).toHaveBeenCalledWith("پروفایل ثبتی و حقوقی حذف شد");
		});
	});

	it("disables fields and hides submit when user lacks permissions", async () => {
		mockAccessState.canCreate = false;
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		vi.mocked(getLegalProfile).mockResolvedValue(mockLegalData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("10101010101")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("10101010101")).toBeDisabled();
		expect(screen.getByDisplayValue("54321")).toBeDisabled();
		expect(screen.queryByRole("button", { name: "ثبت" })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "حذف پروفایل" })).not.toBeInTheDocument();
	});
});
