import { request } from "#src/utils/request/";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteTrafficDatacenter, updateTrafficDatacenter } from "../../api/traffic-datacenters.api";
import CompanyRenameModal from "./CompanyRenameModal";
import "#src/locales";

const mockAccessState = {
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
				if (action === "update")
					return mockAccessState.canUpdate;
				if (action === "delete")
					return mockAccessState.canDelete;
				return true;
			},
		}),
	};
});

vi.mock("#src/utils/request/", () => ({
	request: {
		put: vi.fn(),
		delete: vi.fn(),
	},
	isServerErrorHandled: vi.fn().mockReturnValue(false),
}));

vi.mock("../../api/traffic-datacenters.api", async importOriginal => ({
	...(await importOriginal<any>()),
	updateTrafficDatacenter: vi.fn(),
	deleteTrafficDatacenter: vi.fn(),
}));

vi.mock("../../api/sms-commission-agents.api", async importOriginal => ({
	...(await importOriginal<any>()),
	updateSmsCommissionAgent: vi.fn(),
	deleteSmsCommissionAgent: vi.fn(),
	createSmsCommissionAgent: vi.fn(),
}));

describe("companyRenameModal", () => {
	let queryClient: QueryClient;
	const defaultProps = {
		open: true,
		serviceId: 1,
		companyType: "CP",
		requiresCompanyType: false,
		companyTypeOptions: [{ label: "محتوا", value: "CP" }],
		isSmsCommission: false,
		isDatacenter: false,
		companyId: 101,
		companyName: "شرکت صبا",
		onClose: vi.fn(),
		onRenamed: vi.fn(),
		onDeleted: vi.fn(),
	};

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: { queries: { retry: false, staleTime: Infinity } },
		});
		vi.clearAllMocks();
		mockAccessState.canUpdate = true;
		mockAccessState.canDelete = true;

		window.$message = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
			loading: vi.fn(),
		} as any;

		(request.put as any).mockReturnValue({
			json: vi.fn().mockResolvedValue({ id: 101, name: "شرکت صبا نوین" }),
		});
		(request.delete as any).mockReturnValue({
			json: vi.fn().mockResolvedValue({}),
		});
		(updateTrafficDatacenter as any).mockResolvedValue({ id: 101, name: "دیتاسنتر نوین" });
		(deleteTrafficDatacenter as any).mockResolvedValue({});
	});

	function renderModal(props = {}) {
		return render(
			<ConfigProvider>
				<App>
					<QueryClientProvider client={queryClient}>
						<CompanyRenameModal {...defaultProps} {...props} />
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders company rename fields and pre-fills current name", () => {
		renderModal();

		expect(screen.getByText("ویرایش نام شرکت")).toBeInTheDocument();
		expect(screen.getByText("شرکت صبا")).toBeInTheDocument();
		expect(screen.getByDisplayValue("شرکت صبا")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "اعمال تغییرات" })).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "حذف شرکت" })).toBeInTheDocument();
	});

	it("renders datacenter mode correctly", () => {
		renderModal({ isDatacenter: true, companyName: "دیتاسنتر تهران" });

		expect(screen.getByText("ویرایش نام دیتاسنتر")).toBeInTheDocument();
		expect(screen.getByText("دیتاسنتر تهران")).toBeInTheDocument();
		expect(screen.getByDisplayValue("دیتاسنتر تهران")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "حذف دیتاسنتر" })).toBeInTheDocument();
	});

	it("disables apply changes button when name has not changed", () => {
		renderModal();

		const applyBtn = screen.getByRole("button", { name: "اعمال تغییرات" });
		expect(applyBtn).toBeDisabled();
	});

	it("hides update/delete buttons when user lacks permissions", () => {
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		renderModal();

		expect(screen.queryByRole("button", { name: "اعمال تغییرات" })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "حذف شرکت" })).not.toBeInTheDocument();
	});

	it("submits rename after user modifies name and confirms", async () => {
		const user = userEvent.setup();
		const onRenamed = vi.fn();
		renderModal({ onRenamed });

		const input = screen.getByPlaceholderText("نام شرکت");
		await user.clear(input);
		await user.type(input, "شرکت صبا نوین");

		const applyBtn = screen.getByRole("button", { name: "اعمال تغییرات" });
		expect(applyBtn).toBeEnabled();

		fireEvent.click(applyBtn);

		// Ant Design confirm modal should appear
		await waitFor(() => {
			expect(screen.getByText("آیا از تغییر نام شرکت مطمئن هستید؟")).toBeInTheDocument();
		});

		const confirmBtn = screen.getByRole("button", { name: "بله، تغییر بده" });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(request.put).toHaveBeenCalledWith(
				"common/companies/101/",
				expect.objectContaining({
					json: expect.objectContaining({ name: "شرکت صبا نوین" }),
				}),
			);
			expect(onRenamed).toHaveBeenCalledWith("شرکت صبا نوین", "CP");
			expect(window.$message?.success).toHaveBeenCalledWith("نام شرکت با موفقیت ویرایش شد");
		});
	});

	it("submits datacenter rename in datacenter mode", async () => {
		const user = userEvent.setup();
		const onRenamed = vi.fn();
		renderModal({ isDatacenter: true, onRenamed });

		const input = screen.getByPlaceholderText("نام دیتاسنتر");
		await user.clear(input);
		await user.type(input, "دیتاسنتر مشهد");

		const applyBtn = screen.getByRole("button", { name: "اعمال تغییرات" });
		fireEvent.click(applyBtn);

		await waitFor(() => {
			expect(screen.getByText("آیا از تغییر نام دیتاسنتر مطمئن هستید؟")).toBeInTheDocument();
		});

		const confirmBtn = screen.getByRole("button", { name: "بله، تغییر بده" });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(updateTrafficDatacenter).toHaveBeenCalledWith(101, { name: "دیتاسنتر مشهد" });
			expect(onRenamed).toHaveBeenCalledWith("دیتاسنتر مشهد", "CP");
		});
	});

	it("handles company deletion after confirmation", async () => {
		const onDeleted = vi.fn();
		renderModal({ onDeleted });

		const deleteBtn = screen.getByRole("button", { name: "حذف شرکت" });
		fireEvent.click(deleteBtn);

		await waitFor(() => {
			expect(screen.getByText("آیا از حذف این شرکت مطمئن هستید؟")).toBeInTheDocument();
		});

		// Inside confirm modal, click delete (danger button with text "حذف")
		const confirmDeleteBtn = screen.getAllByRole("button", { name: "حذف" })[0];
		fireEvent.click(confirmDeleteBtn);

		await waitFor(() => {
			expect(request.delete).toHaveBeenCalledWith("common/companies/101/");
			expect(onDeleted).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("شرکت حذف شد");
		});
	});

	it("calls onClose when cancel button is clicked", () => {
		const onClose = vi.fn();
		renderModal({ onClose });

		fireEvent.click(screen.getByRole("button", { name: "انصراف" }));
		expect(onClose).toHaveBeenCalled();
	});
});
