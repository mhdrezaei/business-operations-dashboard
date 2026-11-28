import type { ServiceDto } from "#src/api/common/common.types";
import type { SmsGatewayCustomerDto, SmsGatewayMappingDto } from "../model/sms-gateway.types";
import { fetchCompaniesByService } from "#src/api/common/common.api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	createSmsGatewayMapping,
	deleteSmsGatewayMapping,
	listSmsGatewayCustomers,
	listSmsGatewayMappings,
	updateSmsGatewayMapping,
} from "../api/sms-gateway.api";
import SmsGatewayMappingPanel from "./SmsGatewayMappingPanel";
import "#src/locales";

const mockAccessState = {
	canCreate: true,
	canDelete: true,
};

vi.mock("antd", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		Select: ({ options, value, onChange, placeholder, disabled, "aria-label": ariaLabel }: any) => (
			<select
				role="combobox"
				aria-label={ariaLabel || placeholder}
				value={value ?? ""}
				disabled={disabled}
				onChange={(e) => {
					const val = e.target.value;
					const parsed = !val ? null : Number.isNaN(Number(val)) ? val : Number(val);
					onChange?.(parsed);
				}}
			>
				<option value="">{placeholder || "--"}</option>
				{options?.map((opt: any) => (
					<option key={opt.value} value={opt.value}>
						{opt.label}
					</option>
				))}
			</select>
		),
	};
});

vi.mock("#src/hooks", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
		useAccess: () => ({
			hasDomainPermissionByServiceId: (_domain: string, action: string) => {
				if (action === "create")
					return mockAccessState.canCreate;
				if (action === "delete")
					return mockAccessState.canDelete;
				return true;
			},
		}),
	};
});

vi.mock("#src/api/common/common.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		fetchCompaniesByService: vi.fn(),
	};
});

vi.mock("../api/sms-gateway.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		listSmsGatewayCustomers: vi.fn(),
		listSmsGatewayMappings: vi.fn(),
		createSmsGatewayMapping: vi.fn(),
		updateSmsGatewayMapping: vi.fn(),
		deleteSmsGatewayMapping: vi.fn(),
	};
});

describe("smsGatewayMappingPanel", () => {
	let queryClient: QueryClient;

	const mockServices: ServiceDto[] = [
		{ id: 1, name: "پیامک", code: "sms" } as ServiceDto,
		{ id: 2, name: "پیامک کارمزدی", code: "sms-commission" } as ServiceDto,
		{ id: 3, name: "ترافیک", code: "traffic" } as ServiceDto,
	];

	const mockCustomers: SmsGatewayCustomerDto[] = [
		{
			id: 101,
			value: "مشتری الف",
			is_mapped: false,
			mapped_company_id: null,
			mapped_company_name: null,
		},
		{
			id: 102,
			value: "مشتری ب",
			is_mapped: true,
			mapped_company_id: 10,
			mapped_company_name: "شرکت سپهر",
		},
		{
			id: 103,
			value: "مشتری ج",
			is_mapped: true,
			mapped_company_id: 20,
			mapped_company_name: "شرکت آفتاب",
		},
	];

	const mockMapping102: SmsGatewayMappingDto = {
		id: 500,
		gateway_customer_id: 102,
		company: 10,
		company_name: "شرکت سپهر",
		service: 1,
		service_name: "پیامک",
	};

	const mockCompanies = [
		{ id: 10, name: "شرکت سپهر" },
		{ id: 20, name: "شرکت آفتاب" },
	];

	beforeEach(() => {
		vi.clearAllMocks();
		mockAccessState.canCreate = true;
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

		window.$notification = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
		} as any;

		vi.mocked(listSmsGatewayCustomers).mockResolvedValue(mockCustomers);
		vi.mocked(listSmsGatewayMappings).mockResolvedValue([mockMapping102]);
		vi.mocked(fetchCompaniesByService).mockResolvedValue({
			count: mockCompanies.length,
			next: null,
			previous: null,
			results: mockCompanies,
		} as any);
	});

	function renderPanel(initialEntries: Array<string | { pathname?: string, state?: unknown }> = ["/"]) {
		return render(
			<ConfigProvider>
				<App>
					<QueryClientProvider client={queryClient}>
						<MemoryRouter initialEntries={initialEntries}>
							<SmsGatewayMappingPanel services={mockServices} initialServiceId={1} />
						</MemoryRouter>
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders gateway customers list and filters by manual search", async () => {
		renderPanel();

		await waitFor(() => {
			expect(screen.getByText("مشتریان Gateway (3)")).toBeInTheDocument();
		});

		expect(screen.getByText("مشتری الف")).toBeInTheDocument();
		expect(screen.getByText("مشتری ب")).toBeInTheDocument();
		expect(screen.getByText("مشتری ج")).toBeInTheDocument();

		const searchInput = screen.getByLabelText("جست‌وجوی مشتری Gateway");
		fireEvent.change(searchInput, { target: { value: "سپهر" } });

		expect(screen.getByText("مشتری ب")).toBeInTheDocument();
		expect(screen.queryByText("مشتری الف")).not.toBeInTheDocument();
		expect(screen.queryByText("مشتری ج")).not.toBeInTheDocument();

		fireEvent.change(searchInput, { target: { value: "ناموجود" } });
		expect(screen.getByText("مشتری‌ای با این عبارت پیدا نشد.")).toBeInTheDocument();
	});

	it("supports deep link pre-selection via router location state", async () => {
		renderPanel([{ pathname: "/", state: { gatewayCustomerSearch: "مشتری الف" } }]);

		await waitFor(() => {
			expect(screen.getByLabelText("جست‌وجوی مشتری Gateway")).toHaveValue("مشتری الف");
			expect(screen.getByRole("option", { name: /مشتری الف/ })).toBeInTheDocument();
		});

		const option = screen.getByRole("option", { name: /مشتری الف/ });
		expect(option).toHaveAttribute("aria-selected", "true");
	});

	it("handles 502 gateway unavailable error and retries on button click", async () => {
		vi.mocked(listSmsGatewayCustomers).mockRejectedValueOnce({ response: { status: 502 } });
		renderPanel();

		await waitFor(() => {
			expect(
				screen.getByText("سامانه Gateway در دسترس نیست (خطای ۵۰۲). لطفاً بعداً تلاش کنید."),
			).toBeInTheDocument();
		});

		vi.mocked(listSmsGatewayCustomers).mockResolvedValueOnce(mockCustomers);
		fireEvent.click(screen.getByRole("button", { name: "تلاش دوباره" }));

		await waitFor(() => {
			expect(screen.getByText("مشتری الف")).toBeInTheDocument();
		});
	});

	it("creates a new mapping and displays related gateway warning when company is shared", async () => {
		vi.mocked(createSmsGatewayMapping).mockResolvedValue({
			id: 600,
			gateway_customer_id: 101,
			company: 10,
			company_name: "شرکت سپهر",
			service: 1,
			service_name: "پیامک",
		});

		renderPanel();

		await waitFor(() => {
			expect(screen.getByText("مشتری الف")).toBeInTheDocument();
		});

		// Select unmapped customer "مشتری الف"
		fireEvent.click(screen.getByRole("option", { name: /مشتری الف/ }));

		await waitFor(() => {
			expect(screen.getByText("مپ کردن شرکت")).toBeInTheDocument();
		});

		// Only SMS services should be in service select (not "ترافیک")
		const serviceSelect = screen.getByLabelText("نام سرویس");
		expect(serviceSelect.innerHTML).toContain("پیامک");
		expect(serviceSelect.innerHTML).toContain("پیامک کارمزدی");
		expect(serviceSelect.innerHTML).not.toContain("ترافیک");

		// Wait for companies to load for initialServiceId=1
		const companySelect = screen.getByLabelText("شرکت");
		await waitFor(() => {
			expect(companySelect.innerHTML).toContain("شرکت سپهر");
		});

		fireEvent.change(companySelect, { target: { value: "10" } });

		// Since شرکت سپهر is already mapped to مشتری ب, warning should appear
		await waitFor(() => {
			expect(screen.getByRole("status")).toHaveTextContent("مشتری ب");
		});

		const createBtn = screen.getByRole("button", { name: /ثبت مپینگ/ });
		expect(createBtn).toBeEnabled();
		fireEvent.click(createBtn);

		await waitFor(() => {
			expect(createSmsGatewayMapping).toHaveBeenCalledWith(
				{
					company: 10,
					gateway_customer_id: 101,
				},
				expect.anything(),
			);
			expect(window.$notification?.success).toHaveBeenCalledWith({ message: "مپینگ ثبت شد" });
		});
	});

	it("updates an existing mapping when company is changed", async () => {
		vi.mocked(updateSmsGatewayMapping).mockResolvedValue({
			...mockMapping102,
			company: 20,
			company_name: "شرکت آفتاب",
		});

		renderPanel();

		await waitFor(() => {
			expect(screen.getByText("مشتری ب")).toBeInTheDocument();
		});

		fireEvent.click(screen.getByRole("option", { name: /مشتری ب/ }));

		await waitFor(() => {
			expect(screen.getByText("مدیریت مپینگ")).toBeInTheDocument();
			expect(listSmsGatewayMappings).toHaveBeenCalledWith({ gateway_customer_id: 102 });
		});

		const companySelect = screen.getByLabelText("شرکت");
		await waitFor(() => {
			expect(companySelect.innerHTML).toContain("شرکت آفتاب");
		});

		fireEvent.change(companySelect, { target: { value: "20" } });

		const saveBtn = screen.getByRole("button", { name: /ذخیره تغییرات/ });
		await waitFor(() => {
			expect(saveBtn).toBeEnabled();
		});

		fireEvent.click(saveBtn);

		await waitFor(() => {
			expect(updateSmsGatewayMapping).toHaveBeenCalledWith(500, {
				company: 20,
				gateway_customer_id: 102,
			});
			expect(window.$notification?.success).toHaveBeenCalledWith({ message: "مپینگ ویرایش شد" });
		});
	});

	it("deletes an existing mapping after modal confirmation", async () => {
		vi.mocked(deleteSmsGatewayMapping).mockResolvedValue(undefined);

		renderPanel();

		await waitFor(() => {
			expect(screen.getByText("مشتری ب")).toBeInTheDocument();
		});

		fireEvent.click(screen.getByRole("option", { name: /مشتری ب/ }));

		await waitFor(() => {
			expect(screen.getByRole("button", { name: /حذف مپینگ/ })).toBeEnabled();
		});

		fireEvent.click(screen.getByRole("button", { name: /حذف مپینگ/ }));

		await waitFor(() => {
			expect(screen.getByText(/ارتباط «مشتری ب» با «شرکت سپهر» حذف شود؟/)).toBeInTheDocument();
		});

		const confirmBtns = screen.getAllByRole("button", { name: /حذف مپینگ/ });
		fireEvent.click(confirmBtns[confirmBtns.length - 1]);

		await waitFor(() => {
			expect(deleteSmsGatewayMapping).toHaveBeenCalledWith(500, expect.anything());
			expect(window.$message?.success).toHaveBeenCalledWith("مپینگ با موفقیت حذف شد");
		});
	});

	it("hides create and delete buttons when user lacks RBAC permissions", async () => {
		mockAccessState.canCreate = false;
		mockAccessState.canDelete = false;

		renderPanel();

		await waitFor(() => {
			expect(screen.getByText("مشتری الف")).toBeInTheDocument();
		});

		fireEvent.click(screen.getByRole("option", { name: /مشتری الف/ }));
		expect(screen.queryByRole("button", { name: /ثبت مپینگ/ })).not.toBeInTheDocument();

		fireEvent.click(screen.getByRole("option", { name: /مشتری ب/ }));
		await waitFor(() => {
			expect(screen.getByText("مدیریت مپینگ")).toBeInTheDocument();
		});
		expect(screen.queryByRole("button", { name: /حذف مپینگ/ })).not.toBeInTheDocument();
	});
});
