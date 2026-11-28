import type { CompanyCopySectionKey } from "../model/company-data-copy.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { copyCompanyData, getCompanyDataSnapshot } from "../api/company-data-copy.api";
import CompanyDataCopyModal from "./CompanyDataCopyModal";
import "#src/locales";

vi.mock("antd", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		Select: ({ options, value, onChange, placeholder, disabled }: any) => (
			<select
				role="combobox"
				value={value ?? ""}
				disabled={disabled}
				data-placeholder={placeholder}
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
			getPermittedCompanyTypes: () => [],
			hasDomainPermissionByServiceId: () => true,
			hasCompanyCardAccess: () => true,
		}),
	};
});

vi.mock("#src/api/common/common.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		fetchCompaniesByService: vi.fn().mockResolvedValue({
			results: [
				{ id: 10, name: "شرکت مقصد فرضی", service: 3 },
				{ id: 20, name: "شرکت مبدأ نمونه", service: 3 },
			],
		}),
	};
});

vi.mock("../api/company-data-copy.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		getCompanyDataSnapshot: vi.fn(),
		copyCompanyData: vi.fn(),
	};
});

describe("companyDataCopyModal", () => {
	let queryClient: QueryClient;
	const defaultSections: CompanyCopySectionKey[] = ["public", "legal", "finance", "people"];

	const defaultProps = {
		open: true,
		destinationCompanyId: 10,
		destinationCompanyName: "شرکت مقصد فرضی",
		destinationServiceId: 3,
		serviceOptions: [
			{ label: "سرویس تلکام", value: 3 },
			{ label: "سرویس پیامک", value: 2 },
		],
		sections: defaultSections,
		onClose: vi.fn(),
		onCopied: vi.fn(),
	};

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: { queries: { retry: false, staleTime: Infinity } },
		});
		vi.clearAllMocks();

		window.$notification = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
			open: vi.fn(),
			destroy: vi.fn(),
		} as any;

		// Seed services
		queryClient.setQueryData(["common", "services"], {
			results: [
				{ id: 3, name: "سرویس تلکام", code: "telecom_frame" },
				{ id: 2, name: "سرویس پیامک", code: "sms" },
			],
		});

		// Seed companies for service 3
		queryClient.setQueryData(
			["common", "companies", { serviceId: 3, pageSize: 1000, purpose: "copy" }],
			{
				results: [
					{ id: 10, name: "شرکت مقصد فرضی", service: 3 },
					{ id: 20, name: "شرکت مبدأ نمونه", service: 3 },
				],
			},
		);

		// Seed snapshots
		queryClient.setQueryData(
			["company-profile", "copy-snapshot", { companyId: 10, serviceId: 3, sections: defaultSections }],
			{
				public: { id: 1, name: "مقصد" },
				legal: null,
				finance: null,
				internal: null,
				people: [],
				bankAccounts: [],
				shareholders: [],
			},
		);

		queryClient.setQueryData(
			["company-profile", "copy-snapshot", { companyId: 20, serviceId: 3, sections: defaultSections }],
			{
				public: { id: 2, name: "مبدأ" },
				legal: { id: 2, registration_number: "123" },
				finance: null,
				internal: null,
				people: [],
				bankAccounts: [],
				shareholders: [],
			},
		);

		// Default snapshots mock implementation
		(getCompanyDataSnapshot as any).mockImplementation(({ companyId }: { companyId: number }) => {
			if (companyId === 10) {
				return Promise.resolve({
					public: { id: 1, name: "مقصد" },
					legal: null,
					finance: null,
					internal: null,
					people: [],
					bankAccounts: [],
					shareholders: [],
				});
			}
			if (companyId === 20) {
				return Promise.resolve({
					public: { id: 2, name: "مبدأ" },
					legal: { id: 2, registration_number: "123" },
					finance: null,
					internal: null,
					people: [],
					bankAccounts: [],
					shareholders: [],
				});
			}
			return Promise.resolve({});
		});

		(copyCompanyData as any).mockResolvedValue(["public", "legal"]);
	});

	function renderModal(props = {}) {
		return render(
			<ConfigProvider>
				<App>
					<QueryClientProvider client={queryClient}>
						<CompanyDataCopyModal {...defaultProps} {...props} />
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders destination company name and prompt to select source company", () => {
		renderModal();

		expect(screen.getByText("کپی اطلاعات از شرکت دیگر")).toBeInTheDocument();
		expect(screen.getByText("شرکت مقصد فرضی")).toBeInTheDocument();
		expect(
			screen.getByText("برای دیدن بخش‌های قابل کپی، شرکت مبدأ را انتخاب کنید."),
		).toBeInTheDocument();
	});

	it("disables copy button when no section is selected", () => {
		renderModal();

		const copyBtn = screen.getByRole("button", { name: /کپی اطلاعات/ });
		expect(copyBtn).toBeDisabled();
	});

	it("loads and displays selectable sections when source company is selected", async () => {
		renderModal();

		// 1. Select source service
		const serviceCombobox = screen.getAllByRole("combobox")[0];
		fireEvent.change(serviceCombobox, { target: { value: "3" } });

		// 2. Select source company
		await waitFor(() => {
			const companyCombobox = screen.getAllByRole("combobox")[1];
			expect(companyCombobox).not.toBeDisabled();
		});

		const companyCombobox = screen.getAllByRole("combobox")[1];
		fireEvent.change(companyCombobox, { target: { value: "20" } });

		// Sections should appear
		await waitFor(() => {
			expect(screen.getByText("بخش‌های قابل کپی")).toBeInTheDocument();
			expect(screen.getByText("اطلاعات عمومی شرکت")).toBeInTheDocument();
			expect(screen.getByText("اطلاعات ثبتی و حقوقی")).toBeInTheDocument();
		});

		// Destination has data in "public" -> should show "دارای اطلاعات فعلی" tag
		expect(screen.getByText("دارای اطلاعات فعلی")).toBeInTheDocument();
		// Source has no data in "finance" & "people" -> should show "بدون اطلاعات مبدأ"
		expect(screen.getAllByText("بدون اطلاعات مبدأ").length).toBeGreaterThan(0);
	});

	it("allows toggling checkboxes and confirms copy with replacement warning", async () => {
		const onCopied = vi.fn();
		const onClose = vi.fn();
		renderModal({ onCopied, onClose });

		// 1. Select source service
		const serviceCombobox = screen.getAllByRole("combobox")[0];
		fireEvent.change(serviceCombobox, { target: { value: "3" } });

		// 2. Select source company
		await waitFor(() => {
			const companyCombobox = screen.getAllByRole("combobox")[1];
			expect(companyCombobox).not.toBeDisabled();
		});

		const companyCombobox = screen.getAllByRole("combobox")[1];
		fireEvent.change(companyCombobox, { target: { value: "20" } });

		// Wait for section list to appear
		await waitFor(() => {
			expect(screen.getByText("اطلاعات عمومی شرکت")).toBeInTheDocument();
		});

		// Select the "public" section (which destination already has)
		const checkboxes = screen.getAllByRole("checkbox");
		// checkboxes[0] is select-all, checkboxes[1] is public
		fireEvent.click(checkboxes[1]);

		const copyBtn = screen.getByRole("button", { name: /کپی اطلاعات/ });
		expect(copyBtn).toBeEnabled();

		fireEvent.click(copyBtn);

		// Confirm replacement modal should show
		await waitFor(() => {
			expect(screen.getAllByText("جایگزینی اطلاعات").length).toBeGreaterThan(0);
		});

		const confirmBtn = screen.getByRole("button", { name: "بله، جایگزین کن" });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(copyCompanyData).toHaveBeenCalledWith({
				source: { companyId: 20, serviceId: 3 },
				destination: { companyId: 10, serviceId: 3 },
				sections: ["public"],
			});
			expect(onCopied).toHaveBeenCalled();
			expect(onClose).toHaveBeenCalled();
			expect(window.$notification?.success).toHaveBeenCalled();
		});
	});

	it("calls onClose when cancel button is clicked", () => {
		const onClose = vi.fn();
		renderModal({ onClose });

		fireEvent.click(screen.getByRole("button", { name: "انصراف" }));
		expect(onClose).toHaveBeenCalled();
	});
});
