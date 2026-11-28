import type { CompanyProfileFormValues } from "../../../model/company-profile.form.types";
import type { CompanyPersonDto } from "../model/company-people.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteCompanyPerson, listCompanyPeople, updateCompanyPerson } from "../../../api/key-people.api";
import { companyPeopleListQuery } from "../../../queries/company-people.queries";
import CompanyPeoplePanel from "./CompanyPeoplePanel";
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

vi.mock("../../../api/key-people.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		listCompanyPeople: vi.fn(),
		deleteCompanyPerson: vi.fn(),
		updateCompanyPerson: vi.fn(),
	};
});

vi.mock("../../../queries/company-people.queries", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		companyPeopleListQuery: vi.fn(),
	};
});

function PanelHarness({ companyId = 10 }: { companyId?: number | null }) {
	const methods = useForm<CompanyProfileFormValues>({
		defaultValues: {
			companyId: companyId as any,
			serviceId: 1,
			companyType: "CP",
			colocationMode: "PARTNER",
			companyProfile: null,
		},
	});

	return (
		<FormProvider {...methods}>
			<CompanyPeoplePanel />
		</FormProvider>
	);
}

describe("companyPeoplePanel", () => {
	let queryClient: QueryClient;

	const mockPeople: CompanyPersonDto[] = [
		{
			id: 1,
			company: 10,
			service: 1,
			role: "CEO",
			full_name: "سهراب سپهری",
			is_signatory: true,
			national_id: "0012345678",
			title: "مدیر عامل",
			gender: "MALE",
			official_gazette_number: "100",
			official_gazette_date: "2024-01-01",
			role_slot_group: "signatories",
			role_slot_index: 1,
			contract_order: 1,
			phone: ["09121111111"],
			email: ["sohrab@test.com"],
		},
		{
			id: 2,
			company: 10,
			service: 1,
			role: "CEO",
			full_name: "پروین اعتصامی",
			is_signatory: true,
			national_id: "0022345678",
			title: "قائم مقام مدیر عامل",
			gender: "FEMALE",
			official_gazette_number: "101",
			official_gazette_date: "2024-01-01",
			role_slot_group: "signatories",
			role_slot_index: 2,
			contract_order: 2,
			phone: ["09122222222"],
			email: ["parvin@test.com"],
		},
		{
			id: 3,
			company: 10,
			service: 1,
			role: "BOARD",
			full_name: "سیمین دانشور",
			is_signatory: false,
			national_id: "0032345678",
			title: "عضو هیئت مدیره",
			gender: "FEMALE",
			official_gazette_number: "102",
			official_gazette_date: "2024-01-01",
			role_slot_group: "board_members",
			role_slot_index: 1,
			contract_order: 1,
			phone: ["09123333333"],
			email: ["simin@test.com"],
		},
		{
			id: 4,
			company: 10,
			service: 1,
			role: "OTHER",
			full_name: "جلال آل احمد",
			is_signatory: false,
			national_id: "0042345678",
			title: "مشاور ارشد",
			gender: "MALE",
			official_gazette_number: "103",
			official_gazette_date: "2024-01-01",
			role_slot_group: null,
			role_slot_index: null,
			contract_order: null, // Unassigned
			phone: ["09124444444"],
			email: ["jalal@test.com"],
		},
	];

	beforeEach(() => {
		vi.clearAllMocks();
		mockAccessState.canCreate = true;
		mockAccessState.canUpdate = true;
		mockAccessState.canDelete = true;

		queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, gcTime: 0 },
			},
		});

		window.$message = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
			loading: vi.fn(),
		} as any;

		vi.mocked(listCompanyPeople).mockResolvedValue({
			count: mockPeople.length,
			next: null,
			previous: null,
			results: mockPeople,
		});
	});

	function setupQueryMock(data: CompanyPersonDto[] = mockPeople, isLoading = false, isError = false) {
		vi.mocked(companyPeopleListQuery).mockReturnValue({
			queryKey: ["contracts", "companyPeople", { company: 10 }],
			enabled: true,
			queryFn: async () => {
				if (isError)
					throw new Error("Network error");
				return { count: data.length, next: null, previous: null, results: data };
			},
			staleTime: 60000,
		} as any);

		if (isLoading) {
			queryClient.setQueryData(["contracts", "companyPeople", { company: 10 }], undefined);
		}
		else if (!isError) {
			queryClient.setQueryData(["contracts", "companyPeople", { company: 10 }], {
				count: data.length,
				next: null,
				previous: null,
				results: data,
			});
		}
	}

	function renderComponent(companyId: number | null = 10) {
		return render(
			<ConfigProvider>
				<App>
					<QueryClientProvider client={queryClient}>
						<PanelHarness companyId={companyId} />
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("returns null when companyId is not provided", () => {
		setupQueryMock();
		const { container } = renderComponent(null);
		expect(container.querySelector(".company-people-panel")).not.toBeInTheDocument();
	});

	it("renders empty state when no people are registered", async () => {
		setupQueryMock([]);
		renderComponent();

		expect(screen.getByText("اشخاص کلیدی")).toBeInTheDocument();
		expect(screen.getByText("هنوز شخصی ثبت نشده است")).toBeInTheDocument();
	});

	it("renders grouped people with role cards and unassigned section", () => {
		setupQueryMock();
		renderComponent();

		// Role cards
		expect(screen.getByText("مدیرعامل")).toBeInTheDocument();
		expect(screen.getByText("هیئت رئیسه")).toBeInTheDocument();
		expect(screen.getByText("سایر افراد")).toBeInTheDocument();

		// Person names
		expect(screen.getByText("سهراب سپهری")).toBeInTheDocument();
		expect(screen.getByText("پروین اعتصامی")).toBeInTheDocument();
		expect(screen.getByText("سیمین دانشور")).toBeInTheDocument();
		expect(screen.getByText("جلال آل احمد")).toBeInTheDocument();

		// Signatory tag for signatories
		const signatoryTags = screen.getAllByText("صاحب امضا");
		expect(signatoryTags.length).toBeGreaterThanOrEqual(2);

		// Order indicators (CEO and BOARD each have priority 1)
		expect(screen.getAllByLabelText("اولویت 1").length).toBe(2);
		expect(screen.getByLabelText("اولویت 2")).toBeInTheDocument();

		// Unassigned person action
		expect(screen.getByRole("button", { name: /افزودن به قرارداد/ })).toBeInTheDocument();
	});

	it("filters people by search keyword", () => {
		setupQueryMock();
		renderComponent();

		const searchInput = screen.getByPlaceholderText("جستجو بر اساس نام و نام خانوادگی");
		fireEvent.change(searchInput, { target: { value: "سیمین" } });

		expect(screen.getByText("سیمین دانشور")).toBeInTheDocument();
		expect(screen.queryByText("سهراب سپهری")).not.toBeInTheDocument();
		expect(screen.queryByText("پروین اعتصامی")).not.toBeInTheDocument();
		expect(screen.queryByText("جلال آل احمد")).not.toBeInTheDocument();
	});

	it("shows empty filter state when search matches nobody", () => {
		setupQueryMock();
		renderComponent();

		const searchInput = screen.getByPlaceholderText("جستجو بر اساس نام و نام خانوادگی");
		fireEvent.change(searchInput, { target: { value: "ناموجود در لیست" } });

		expect(screen.getByText("شخصی با این فیلترها پیدا نشد")).toBeInTheDocument();
	});

	it("filters people when signatory switch is toggled", () => {
		setupQueryMock();
		renderComponent();

		const signatorySwitch = screen.getByRole("switch");
		fireEvent.click(signatorySwitch);

		// Only signatories (سهراب and پروین) should remain
		expect(screen.getByText("سهراب سپهری")).toBeInTheDocument();
		expect(screen.getByText("پروین اعتصامی")).toBeInTheDocument();
		expect(screen.queryByText("سیمین دانشور")).not.toBeInTheDocument();
		expect(screen.queryByText("جلال آل احمد")).not.toBeInTheDocument();
	});

	it("opens view modal when clicking view button", () => {
		setupQueryMock();
		renderComponent();

		const viewButtons = screen.getAllByRole("button", { name: /مشاهده/ });
		fireEvent.click(viewButtons[0]);

		expect(screen.getByText("مشاهده شخص کلیدی")).toBeInTheDocument();
	});

	it("opens create modal when clicking add person toolbar button", () => {
		setupQueryMock();
		renderComponent();

		const addPersonBtn = screen.getByRole("button", { name: /افزودن شخص/ });
		fireEvent.click(addPersonBtn);

		expect(screen.getByText("ثبت شخص", { selector: ".ant-modal-title" })).toBeInTheDocument();
	});

	it("opens edit modal when clicking edit button on a person row", () => {
		setupQueryMock();
		renderComponent();

		const editButtons = screen.getAllByRole("button", { name: /ویرایش/ });
		fireEvent.click(editButtons[0]);

		expect(screen.getByText("ویرایش شخص کلیدی", { selector: ".ant-modal-title" })).toBeInTheDocument();
	});

	it("deletes a person when confirmed in popconfirm", async () => {
		vi.mocked(deleteCompanyPerson).mockResolvedValue(undefined as any);
		setupQueryMock();
		renderComponent();

		const deleteButtons = screen.getAllByRole("button", { name: /حذف/ });
		fireEvent.click(deleteButtons[0]);

		// Popconfirm prompt
		await waitFor(() => {
			expect(screen.getByText("این شخص حذف شود؟")).toBeInTheDocument();
		});

		// Confirm button inside Popconfirm popover
		const confirmBtn = screen.getByRole("button", { name: /^حذف$/ });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(deleteCompanyPerson).toHaveBeenCalledWith(1);
			expect(window.$message?.success).toHaveBeenCalledWith("شخص حذف شد");
		});
	});

	it("moves person up in contract order when clicking arrow up", async () => {
		vi.mocked(updateCompanyPerson).mockResolvedValue({} as any);
		setupQueryMock();
		renderComponent();

		// Second CEO person (order 2) has arrow up enabled
		const arrowUpBtns = screen.getAllByLabelText("انتقال به جایگاه بالاتر");
		const enabledArrowUp = arrowUpBtns.find(btn => !btn.hasAttribute("disabled"));
		expect(enabledArrowUp).toBeDefined();

		fireEvent.click(enabledArrowUp!);

		await waitFor(() => {
			expect(updateCompanyPerson).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("ترتیب قرارداد به‌روزرسانی شد");
		});
	});

	it("moves person down in contract order when clicking arrow down", async () => {
		vi.mocked(updateCompanyPerson).mockResolvedValue({} as any);
		setupQueryMock();
		renderComponent();

		// First CEO person (order 1) has arrow down enabled
		const arrowDownBtns = screen.getAllByLabelText("انتقال به جایگاه پایین‌تر");
		const enabledArrowDown = arrowDownBtns.find(btn => !btn.hasAttribute("disabled"));
		expect(enabledArrowDown).toBeDefined();

		fireEvent.click(enabledArrowDown!);

		await waitFor(() => {
			expect(updateCompanyPerson).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("ترتیب قرارداد به‌روزرسانی شد");
		});
	});

	it("removes person from contract order when clicking remove from contract button", async () => {
		vi.mocked(updateCompanyPerson).mockResolvedValue({} as any);
		setupQueryMock();
		renderComponent();

		const removeFromContractBtns = screen.getAllByLabelText("حذف از قرارداد");
		fireEvent.click(removeFromContractBtns[0]);

		await waitFor(() => {
			expect(updateCompanyPerson).toHaveBeenCalledWith(
				1,
				expect.objectContaining({
					contract_order: null,
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("شخص از ترتیب قرارداد خارج شد");
		});
	});

	it("adds unassigned person to contract order", async () => {
		vi.mocked(updateCompanyPerson).mockResolvedValue({} as any);
		setupQueryMock();
		renderComponent();

		const addToContractBtn = screen.getByRole("button", { name: /افزودن به قرارداد/ });
		fireEvent.click(addToContractBtn);

		await waitFor(() => {
			expect(updateCompanyPerson).toHaveBeenCalledWith(
				4,
				expect.objectContaining({
					contract_order: 1, // First unassigned person in role "OTHER"
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("ترتیب قرارداد به‌روزرسانی شد");
		});
	});

	it("disables or hides action buttons based on RBAC permissions", () => {
		mockAccessState.canCreate = false;
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		setupQueryMock();
		renderComponent();

		// Create button hidden
		expect(screen.queryByRole("button", { name: /افزودن شخص/ })).not.toBeInTheDocument();

		// Edit button hidden
		expect(screen.queryByRole("button", { name: /ویرایش/ })).not.toBeInTheDocument();

		// Delete button hidden
		expect(screen.queryByRole("button", { name: /حذف/ })).not.toBeInTheDocument();

		// Move buttons and add to contract hidden
		expect(screen.queryByLabelText("انتقال به جایگاه بالاتر")).not.toBeInTheDocument();
		expect(screen.queryByLabelText("انتقال به جایگاه پایین‌تر")).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /افزودن به قرارداد/ })).not.toBeInTheDocument();

		// View button remains visible
		expect(screen.getAllByRole("button", { name: /مشاهده/ }).length).toBeGreaterThan(0);
	});
});
