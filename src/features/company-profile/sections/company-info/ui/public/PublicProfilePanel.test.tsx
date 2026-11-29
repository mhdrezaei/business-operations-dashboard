import type { CompanyProfileFormValues } from "#src/features/company-profile/model/company-profile.form.types.js";
import {
	createPublicProfile,
	deletePublicProfile,
	getPublicProfile,
	updatePublicProfile,
} from "#src/features/company-profile/api/company-profile.api";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PublicProfilePanel from "./PublicProfilePanel";
import "#src/locales";

vi.mock("../../../company-info/ui/CompanyInfoMapField", () => ({
	default: ({ disabled }: any) => <div data-testid="map-field" data-disabled={disabled}>فیلد نقشه</div>,
}));

vi.mock("#src/features/company-profile/api/company-profile.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		getPublicProfile: vi.fn(),
		createPublicProfile: vi.fn(),
		updatePublicProfile: vi.fn(),
		deletePublicProfile: vi.fn(),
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
			<PublicProfilePanel companyId={companyId} />
		</FormProvider>
	);
}

describe("publicProfilePanel", () => {
	const mockProfileData = {
		id: 100,
		company: 10,
		service: 1,
		legal_name: "شرکت تست آریا",
		brand_name: "تست‌کو",
		legal_address: "تهران، خیابان ولیعصر",
		postal_code: "1234567890",
		map_address: "تهران",
		map_latitude: "35.6892",
		map_longitude: "51.3890",
		phone: ["02188888888"],
		mobile: ["09123456789"],
		fax: [],
		email: ["info@test.com"],
		website: "https://test.com",
		working_hours: "شنبه تا چهارشنبه ۸ الی ۱۷",
		social_links: { telegram: "https://t.me/test" },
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

	it("renders loading spinner initially while fetching public profile", () => {
		vi.mocked(getPublicProfile).mockReturnValue(new Promise(() => {}));
		renderPanel();

		expect(document.querySelector(".ant-spin")).toBeInTheDocument();
	});

	it("renders empty form for new profile when getPublicProfile returns null", async () => {
		vi.mocked(getPublicProfile).mockResolvedValue(null as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByPlaceholderText("نام حقوقی")).toBeInTheDocument();
		});

		expect(screen.getByPlaceholderText("نام حقوقی")).toHaveValue("");
		expect(screen.getByPlaceholderText("نام برند")).toHaveValue("");
		// Delete button should not appear for unsaved/new profile
		expect(screen.queryByRole("button", { name: "حذف پروفایل" })).not.toBeInTheDocument();
	});

	it("renders populated form when existing profile is loaded", async () => {
		vi.mocked(getPublicProfile).mockResolvedValue(mockProfileData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("شرکت تست آریا")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("تست‌کو")).toBeInTheDocument();
		expect(screen.getByDisplayValue("تهران، خیابان ولیعصر")).toBeInTheDocument();
		expect(screen.getByDisplayValue("https://test.com")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "حذف پروفایل" })).toBeInTheDocument();
	}, 15000);

	it("creates new public profile on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(getPublicProfile).mockResolvedValue(null as any);
		vi.mocked(createPublicProfile).mockResolvedValue({ ...mockProfileData, id: 101 } as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByPlaceholderText("نام حقوقی")).toBeInTheDocument();
		});

		const legalNameInput = screen.getByPlaceholderText("نام حقوقی");
		const brandNameInput = screen.getByPlaceholderText("نام برند");

		await user.type(legalNameInput, "شرکت دانش‌بنیان نوین");
		await user.type(brandNameInput, "نوین‌تک");

		const submitBtn = screen.getByRole("button", { name: "ثبت" });
		expect(submitBtn).toBeEnabled();

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createPublicProfile).toHaveBeenCalledWith(
				expect.objectContaining({
					legal_name: "شرکت دانش‌بنیان نوین",
					brand_name: "نوین‌تک",
					company: 10,
					service: 1,
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("اطلاعات عمومی شرکت ایجاد شد");
		});
	}, 15000);

	it("updates existing public profile on submit", async () => {
		const user = userEvent.setup();
		vi.mocked(getPublicProfile).mockResolvedValue(mockProfileData as any);
		vi.mocked(updatePublicProfile).mockResolvedValue({ ...mockProfileData, brand_name: "برند به‌روزرسانی‌شده" } as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("تست‌کو")).toBeInTheDocument();
		});

		const brandNameInput = screen.getByDisplayValue("تست‌کو");
		await user.clear(brandNameInput);
		await user.type(brandNameInput, "برند به‌روزرسانی‌شده");

		const submitBtn = screen.getByRole("button", { name: "ثبت" });
		expect(submitBtn).toBeEnabled();

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(updatePublicProfile).toHaveBeenCalledWith(
				100,
				expect.objectContaining({
					brand_name: "برند به‌روزرسانی‌شده",
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("اطلاعات عمومی ذخیره شد");
		});
	}, 15000);

	it("deletes public profile when confirmed in modal", async () => {
		vi.mocked(getPublicProfile).mockResolvedValue(mockProfileData as any);
		vi.mocked(deletePublicProfile).mockResolvedValue(undefined as any);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByRole("button", { name: "حذف پروفایل" })).toBeInTheDocument();
		});

		const deleteBtn = screen.getByRole("button", { name: "حذف پروفایل" });
		fireEvent.click(deleteBtn);

		// Ant Design modal.confirm
		await waitFor(() => {
			expect(screen.getByText("حذف پروفایل", { selector: ".ant-modal-title" })).toBeInTheDocument();
		});

		// Click the confirm button in the dialog
		const confirmBtns = screen.getAllByRole("button", { name: "حذف پروفایل" });
		const dialogConfirmBtn = confirmBtns[confirmBtns.length - 1];
		fireEvent.click(dialogConfirmBtn);

		await waitFor(() => {
			expect(deletePublicProfile).toHaveBeenCalledWith(100);
			expect(window.$message?.success).toHaveBeenCalledWith("پروفایل عمومی شرکت حذف شد");
		});
	});

	it("disables fields and hides submit when user lacks permissions", async () => {
		mockAccessState.canCreate = false;
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		vi.mocked(getPublicProfile).mockResolvedValue(mockProfileData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByDisplayValue("شرکت تست آریا")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("شرکت تست آریا")).toBeDisabled();
		expect(screen.getByDisplayValue("تست‌کو")).toBeDisabled();
		expect(screen.queryByRole("button", { name: "ثبت" })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "حذف پروفایل" })).not.toBeInTheDocument();
	});

	it("allows adding and removing social links", async () => {
		vi.mocked(getPublicProfile).mockResolvedValue(mockProfileData as any);
		renderPanel();

		await waitFor(() => {
			expect(screen.getByText("افزودن شبکه اجتماعی")).toBeInTheDocument();
		});

		const addSocialBtn = screen.getByText("افزودن شبکه اجتماعی");
		fireEvent.click(addSocialBtn);

		await waitFor(() => {
			const labelInputs = screen.getAllByLabelText("عنوان");
			expect(labelInputs.length).toBeGreaterThan(1);
		});

		// Click delete on the first social link
		const deleteButtons = screen.getAllByRole("button", { name: /حذف/ });
		const socialDeleteBtn = deleteButtons.find(btn => btn.closest(".company-social-links__row"));
		expect(socialDeleteBtn).toBeDefined();
		fireEvent.click(socialDeleteBtn!);
	});
});
