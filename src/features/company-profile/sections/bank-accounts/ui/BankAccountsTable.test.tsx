import type { CompanyProfileFormValues } from "../../../model/company-profile.form.types";
import type { BankAccountDto } from "../model/bank-accounts.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteBankAccount, listBankAccounts, updateBankAccount } from "../../../api/bank-accounts.api";
import { bankAccountsByCompanyQuery } from "../../../queries/bank-accounts.queries";
import { CONTRACT_ORDER_MAX } from "../../../shared/utils/contract-order";
import BankAccountsTable from "./BankAccountsTable";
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

vi.mock("../../../api/bank-accounts.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		listBankAccounts: vi.fn(),
		deleteBankAccount: vi.fn(),
		updateBankAccount: vi.fn(),
	};
});

vi.mock("../../../queries/bank-accounts.queries", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		bankAccountsByCompanyQuery: vi.fn(),
	};
});

function TableHarness({ serviceId = 3, companyId = 25 }: { serviceId?: number, companyId?: number }) {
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
			<BankAccountsTable serviceId={serviceId} companyId={companyId} />
		</FormProvider>
	);
}

describe("bankAccountsTable", () => {
	let queryClient: QueryClient;

	const mockAccounts: BankAccountDto[] = [
		{
			id: 1,
			company: 25,
			service: 3,
			bank_name: "بانک ملت",
			account_holder_name: "شرکت توسعه آریا",
			account_number: "111222333",
			card_number: "6104337812345678",
			iban: "IR120120000000123456789012",
			contract_order: 1,
		},
		{
			id: 2,
			company: 25,
			service: 3,
			bank_name: "بانک سامان",
			account_holder_name: "شرکت توسعه آریا",
			account_number: "444555666",
			card_number: "6219861011223344",
			iban: "IR980560000000000444555666",
			contract_order: 2,
		},
		{
			id: 3,
			company: 25,
			service: 3,
			bank_name: "بانک تجارت",
			account_holder_name: "شرکت توسعه آریا",
			account_number: "777888999",
			card_number: "5859831099887766",
			iban: "IR550180000000000777888999",
			contract_order: null, // Unassigned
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

		vi.mocked(listBankAccounts).mockResolvedValue({
			count: mockAccounts.length,
			next: null,
			previous: null,
			results: mockAccounts,
		});
	});

	function setupQueryMock(data: BankAccountDto[] = mockAccounts, isError = false) {
		vi.mocked(bankAccountsByCompanyQuery).mockReturnValue({
			queryKey: ["contracts", "bankAccounts", { companyId: 25 }],
			enabled: true,
			queryFn: async () => {
				if (isError)
					throw new Error("Network error");
				return { count: data.length, next: null, previous: null, results: data };
			},
			staleTime: 60000,
		} as any);

		if (!isError) {
			queryClient.setQueryData(["contracts", "bankAccounts", { companyId: 25 }], {
				count: data.length,
				next: null,
				previous: null,
				results: data,
			});
		}
	}

	function renderComponent() {
		return render(
			<ConfigProvider>
				<App>
					<QueryClientProvider client={queryClient}>
						<TableHarness />
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders empty state when no bank accounts exist", () => {
		setupQueryMock([]);
		renderComponent();

		expect(screen.getByText("حساب‌های بانکی")).toBeInTheDocument();
		expect(screen.getByText("هنوز حساب بانکی ثبت نشده است")).toBeInTheDocument();
	});

	it("renders bank account cards with formatted IBAN and card number", () => {
		setupQueryMock();
		renderComponent();

		// Section titles
		expect(screen.getByText("حساب‌های بانکی قرارداد")).toBeInTheDocument();
		expect(screen.getByText("سایر حساب‌ها")).toBeInTheDocument();

		// Bank names
		expect(screen.getByText("بانک ملت")).toBeInTheDocument();
		expect(screen.getByText("بانک سامان")).toBeInTheDocument();
		expect(screen.getByText("بانک تجارت")).toBeInTheDocument();

		// Formatted card numbers and IBANs
		expect(screen.getByText("6104 3378 1234 5678")).toBeInTheDocument();
		expect(screen.getByText("IR12-0120-0000-0012-3456-7890-12")).toBeInTheDocument();
		expect(screen.getByText("6219 8610 1122 3344")).toBeInTheDocument();
		expect(screen.getByText("IR98-0560-0000-0000-0444-5556-66")).toBeInTheDocument();

		// Priority badges
		expect(screen.getByLabelText("اولویت 1")).toBeInTheDocument();
		expect(screen.getByLabelText("اولویت 2")).toBeInTheDocument();
	});

	it("opens create modal when clicking add account button", () => {
		setupQueryMock();
		renderComponent();

		const addBtn = screen.getByRole("button", { name: /افزودن حساب/ });
		fireEvent.click(addBtn);

		expect(screen.getByText("ثبت حساب", { selector: ".ant-modal-title" })).toBeInTheDocument();
	});

	it("opens edit modal with selected account details when clicking edit button", () => {
		setupQueryMock();
		renderComponent();

		const editBtns = screen.getAllByRole("button", { name: /ویرایش/ });
		fireEvent.click(editBtns[0]);

		expect(screen.getByText("ویرایش حساب", { selector: ".ant-modal-title" })).toBeInTheDocument();
		expect(screen.getByDisplayValue("بانک ملت")).toBeInTheDocument();
	});

	it("deletes an account when confirmed in popconfirm", async () => {
		vi.mocked(deleteBankAccount).mockResolvedValue(undefined as any);
		setupQueryMock();
		renderComponent();

		const deleteBtns = screen.getAllByRole("button", { name: /حذف/ });
		fireEvent.click(deleteBtns[0]);

		await waitFor(() => {
			expect(screen.getByText("این حساب حذف شود؟")).toBeInTheDocument();
		});

		const confirmBtn = screen.getByRole("button", { name: /^حذف$/ });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(deleteBankAccount).toHaveBeenCalledWith(1);
			expect(window.$message?.success).toHaveBeenCalledWith("حساب حذف شد");
		});
	});

	it("moves account up in priority order when clicking arrow up", async () => {
		vi.mocked(updateBankAccount).mockResolvedValue({} as any);
		setupQueryMock();
		renderComponent();

		const arrowUpBtns = screen.getAllByLabelText("انتقال به جایگاه بالاتر");
		const enabledArrowUp = arrowUpBtns.find(btn => !btn.hasAttribute("disabled"));
		expect(enabledArrowUp).toBeDefined();

		fireEvent.click(enabledArrowUp!);

		await waitFor(() => {
			expect(updateBankAccount).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("ترتیب حساب‌ها به‌روزرسانی شد");
		});
	});

	it("moves account down in priority order when clicking arrow down", async () => {
		vi.mocked(updateBankAccount).mockResolvedValue({} as any);
		setupQueryMock();
		renderComponent();

		const arrowDownBtns = screen.getAllByLabelText("انتقال به جایگاه پایین‌تر");
		const enabledArrowDown = arrowDownBtns.find(btn => !btn.hasAttribute("disabled"));
		expect(enabledArrowDown).toBeDefined();

		fireEvent.click(enabledArrowDown!);

		await waitFor(() => {
			expect(updateBankAccount).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("ترتیب حساب‌ها به‌روزرسانی شد");
		});
	});

	it("removes account from contract order when clicking remove from contract", async () => {
		vi.mocked(updateBankAccount).mockResolvedValue({} as any);
		setupQueryMock();
		renderComponent();

		const removeContractBtns = screen.getAllByLabelText("حذف از قرارداد");
		fireEvent.click(removeContractBtns[0]);

		await waitFor(() => {
			expect(updateBankAccount).toHaveBeenCalledWith(
				1,
				expect.objectContaining({
					contract_order: null,
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("حساب از ترتیب قرارداد خارج شد");
		});
	});

	it("adds unassigned account to contract order when below max limit", async () => {
		vi.mocked(updateBankAccount).mockResolvedValue({} as any);
		setupQueryMock();
		renderComponent();

		const addContractBtn = screen.getByRole("button", { name: /افزودن به قرارداد/ });
		fireEvent.click(addContractBtn);

		await waitFor(() => {
			expect(updateBankAccount).toHaveBeenCalledWith(
				3,
				expect.objectContaining({
					contract_order: 3, // Next after 2 existing ordered accounts
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("ترتیب حساب‌ها به‌روزرسانی شد");
		});
	});

	it("shows error toast when adding to contract exceeds CONTRACT_ORDER_MAX", async () => {
		const maxedAccounts: BankAccountDto[] = Array.from({ length: CONTRACT_ORDER_MAX }, (_, idx) => ({
			id: idx + 1,
			company: 25,
			service: 3,
			bank_name: `بانک ${idx + 1}`,
			account_holder_name: "شرکت",
			account_number: `100${idx}`,
			card_number: "",
			iban: "",
			contract_order: idx + 1,
		}));

		maxedAccounts.push({
			id: 99,
			company: 25,
			service: 3,
			bank_name: "بانک اضافه",
			account_holder_name: "شرکت",
			account_number: "99999",
			card_number: "",
			iban: "",
			contract_order: null,
		});

		setupQueryMock(maxedAccounts);
		renderComponent();

		const addContractBtn = screen.getByRole("button", { name: /افزودن به قرارداد/ });
		fireEvent.click(addContractBtn);

		await waitFor(() => {
			expect(window.$message?.error).toHaveBeenCalledWith(
				`حداکثر ${CONTRACT_ORDER_MAX} مورد می‌توانند در قرارداد نمایش داده شوند.`,
			);
		});

		expect(updateBankAccount).not.toHaveBeenCalled();
	});

	it("hides action buttons when user lacks RBAC permissions", () => {
		mockAccessState.canCreate = false;
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		setupQueryMock();
		renderComponent();

		expect(screen.queryByRole("button", { name: /افزودن حساب/ })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /ویرایش/ })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /حذف/ })).not.toBeInTheDocument();
		expect(screen.queryByLabelText("انتقال به جایگاه بالاتر")).not.toBeInTheDocument();
		expect(screen.queryByLabelText("انتقال به جایگاه پایین‌تر")).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /افزودن به قرارداد/ })).not.toBeInTheDocument();
	});
});
