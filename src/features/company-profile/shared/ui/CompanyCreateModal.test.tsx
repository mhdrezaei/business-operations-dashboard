import { request } from "#src/utils/request/";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSmsCommissionAgent } from "../../api/sms-commission-agents.api";
import { createTrafficDatacenter } from "../../api/traffic-datacenters.api";
import CompanyCreateModal from "./CompanyCreateModal";
import "#src/locales";

vi.mock("#src/utils/request/", () => ({
	request: {
		post: vi.fn(),
	},
	isServerErrorHandled: vi.fn().mockReturnValue(false),
}));

vi.mock("../../api/traffic-datacenters.api", async importOriginal => ({
	...(await importOriginal<any>()),
	createTrafficDatacenter: vi.fn(),
}));

vi.mock("../../api/sms-commission-agents.api", async importOriginal => ({
	...(await importOriginal<any>()),
	createSmsCommissionAgent: vi.fn(),
}));

describe("companyCreateModal", () => {
	let queryClient: QueryClient;
	const defaultProps = {
		open: true,
		serviceId: 1,
		companyType: null,
		requiresCompanyType: false,
		companyTypeOptions: [
			{ label: "نوع اول", value: "TYPE_1" },
			{ label: "نوع دوم", value: "TYPE_2" },
		],
		isSmsCommission: false,
		isDatacenter: false,
		serviceOptions: [{ label: "Traffic Service", value: 1 }],
		onClose: vi.fn(),
		onCreated: vi.fn(),
	};

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: { queries: { retry: false, staleTime: Infinity } },
		});
		vi.clearAllMocks();

		window.$message = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
			loading: vi.fn(),
		} as any;

		(request.post as any).mockReturnValue({
			json: vi.fn().mockResolvedValue({ id: 55, name: "شرکت تست", service: 1 }),
		});
		(createTrafficDatacenter as any).mockResolvedValue({ id: 77, name: "دیتاسنتر تست" });
		(createSmsCommissionAgent as any).mockResolvedValue({ id: 88, name: "نماینده تست", company: 55 });
	});

	function renderModal(props = {}) {
		return render(
			<ConfigProvider>
				<App>
					<QueryClientProvider client={queryClient}>
						<CompanyCreateModal {...defaultProps} {...props} />
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders normal company creation fields correctly", () => {
		renderModal();

		expect(screen.getByText("ایجاد شرکت جدید")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "ثبت شرکت" })).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "انصراف" })).toBeInTheDocument();
		expect(screen.getByPlaceholderText("نام شرکت")).toBeInTheDocument();
		expect(screen.queryByPlaceholderText("نام نماینده فروش")).not.toBeInTheDocument();
	});

	it("renders datacenter mode correctly", () => {
		renderModal({ isDatacenter: true });

		expect(screen.getByText("ایجاد دیتاسنتر جدید")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "ثبت دیتاسنتر" })).toBeInTheDocument();
		expect(screen.getByPlaceholderText("نام دیتاسنتر")).toBeInTheDocument();
	});

	it("renders SMS commission fields when isSmsCommission is true", () => {
		renderModal({ isSmsCommission: true });

		expect(screen.getByPlaceholderText("نام شرکت")).toBeInTheDocument();
		expect(screen.getByPlaceholderText("نام نماینده فروش")).toBeInTheDocument();
	});

	it("shows companyType select when requiresCompanyType is true", () => {
		renderModal({ requiresCompanyType: true });

		expect(screen.getByText("نوع شرکت")).toBeInTheDocument();
	});

	it("shows warning toast if requiresCompanyType is true but companyType is missing on submit", async () => {
		const user = userEvent.setup();
		renderModal({ requiresCompanyType: true, companyType: null });

		const nameInput = screen.getByPlaceholderText("نام شرکت");
		await user.type(nameInput, "شرکت پیشگام");

		const submitBtn = screen.getByRole("button", { name: "ثبت شرکت" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(window.$message?.warning).toHaveBeenCalledWith("نوع شرکت را انتخاب کنید");
		});
	});

	it("shows warning toast if isSmsCommission is true but agent_name is missing on submit", async () => {
		const user = userEvent.setup();
		renderModal({ isSmsCommission: true });

		const nameInput = screen.getByPlaceholderText("نام شرکت");
		await user.type(nameInput, "شرکت پیامکی");

		const submitBtn = screen.getByRole("button", { name: "ثبت شرکت" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(window.$message?.warning).toHaveBeenCalledWith("نام نماینده فروش را وارد کنید");
		});
	});

	it("creates regular company successfully and triggers onCreated callback", async () => {
		const user = userEvent.setup();
		const onCreated = vi.fn();
		renderModal({ onCreated });

		const nameInput = screen.getByPlaceholderText("نام شرکت");
		await user.type(nameInput, "شرکت فناوری نوین");

		const submitBtn = screen.getByRole("button", { name: "ثبت شرکت" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(request.post).toHaveBeenCalledWith("common/companies/", {
				json: {
					name: "شرکت فناوری نوین",
					service: 1,
					company_type: undefined,
				},
			});
			expect(onCreated).toHaveBeenCalledWith(55);
			expect(window.$message?.success).toHaveBeenCalledWith("شرکت با موفقیت ایجاد شد");
		});
	});

	it("creates datacenter successfully in datacenter mode", async () => {
		const user = userEvent.setup();
		const onCreated = vi.fn();
		renderModal({ isDatacenter: true, onCreated });

		const nameInput = screen.getByPlaceholderText("نام دیتاسنتر");
		await user.type(nameInput, "دیتاسنتر اصفهان");

		const submitBtn = screen.getByRole("button", { name: "ثبت دیتاسنتر" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createTrafficDatacenter).toHaveBeenCalledWith({ name: "دیتاسنتر اصفهان" });
			expect(onCreated).toHaveBeenCalledWith(77);
			expect(window.$message?.success).toHaveBeenCalledWith("دیتاسنتر با موفقیت ایجاد شد");
		});
	});

	it("creates SMS commission agent alongside company when isSmsCommission is true", async () => {
		const user = userEvent.setup();
		const onCreated = vi.fn();
		renderModal({ isSmsCommission: true, onCreated });

		const nameInput = screen.getByPlaceholderText("نام شرکت");
		await user.type(nameInput, "شرکت اس‌ام‌اس همراه");

		const agentInput = screen.getByPlaceholderText("نام نماینده فروش");
		await user.type(agentInput, "نماینده ویژه");

		const submitBtn = screen.getByRole("button", { name: "ثبت شرکت" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(request.post).toHaveBeenCalled();
			expect(createSmsCommissionAgent).toHaveBeenCalledWith({
				name: "نماینده ویژه",
				company: 55,
			});
			expect(onCreated).toHaveBeenCalledWith(55);
		});
	});

	it("calls onClose when cancel button is clicked", () => {
		const onClose = vi.fn();
		renderModal({ onClose });

		fireEvent.click(screen.getByRole("button", { name: "انصراف" }));
		expect(onClose).toHaveBeenCalled();
	});
});
