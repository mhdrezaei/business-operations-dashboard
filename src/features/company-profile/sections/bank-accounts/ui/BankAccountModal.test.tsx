import type { BankAccountDto } from "../model/bank-accounts.types";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createBankAccount, updateBankAccount } from "../../../api/bank-accounts.api";
import BankAccountModal from "./BankAccountModal";
import "#src/locales";

vi.mock("../../../api/bank-accounts.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		createBankAccount: vi.fn(),
		updateBankAccount: vi.fn(),
	};
});

describe("bankAccountModal", () => {
	const mockAccount: BankAccountDto = {
		id: 50,
		company: 25,
		service: 3,
		bank_name: "بانک ملت",
		account_holder_name: "شرکت نمونه",
		account_number: "1234567890",
		iban: "IR120120000000123456789012",
		card_number: "6104337812345678",
		contract_order: 1,
	};

	beforeEach(() => {
		vi.clearAllMocks();
		window.$message = {
			success: vi.fn(),
			error: vi.fn(),
			warning: vi.fn(),
			info: vi.fn(),
			loading: vi.fn(),
		} as any;
	});

	function renderModal(props: {
		open?: boolean
		editing?: BankAccountDto | null
		disabled?: boolean
		onClose?: () => void
		onSaved?: () => void
	} = {}) {
		const {
			open = true,
			editing = null,
			disabled = false,
			onClose = vi.fn(),
			onSaved = vi.fn(),
		} = props;

		return {
			onClose,
			onSaved,
			...render(
				<ConfigProvider>
					<App>
						<BankAccountModal
							open={open}
							serviceId={3}
							companyId={25}
							editing={editing}
							disabled={disabled}
							onClose={onClose}
							onSaved={onSaved}
						/>
					</App>
				</ConfigProvider>,
			),
		};
	}

	it("renders create modal with empty fields and disabled submit button", () => {
		renderModal({ editing: null });

		expect(screen.getByText("ثبت حساب", { selector: ".ant-modal-title" })).toBeInTheDocument();
		expect(screen.getByPlaceholderText("نام بانک")).toHaveValue("");
		expect(screen.getByPlaceholderText("نام صاحب حساب")).toHaveValue("");
		expect(screen.getByPlaceholderText("شماره حساب")).toHaveValue("");

		const submitBtn = screen.getByRole("button", { name: "ثبت حساب" });
		expect(submitBtn).toBeDisabled();
	});

	it("validates required bank name and account holder name, and requires at least one account identifier", async () => {
		renderModal({ editing: null });

		const bankInput = screen.getByPlaceholderText("نام بانک");
		const holderInput = screen.getByPlaceholderText("نام صاحب حساب");

		fireEvent.change(bankInput, { target: { value: "بانک سامان" } });
		fireEvent.change(holderInput, { target: { value: "شرکت سامان" } });

		// Touch and clear card_number so fieldState.error displays
		const cardFirstSegment = screen.getAllByPlaceholderText("••••")[0];
		fireEvent.change(cardFirstSegment, { target: { value: "1" } });
		fireEvent.change(cardFirstSegment, { target: { value: "" } });

		// Missing account_number, iban, card_number -> superRefine error
		await waitFor(() => {
			expect(
				screen.getByText("حداقل یکی از فیلدهای شماره حساب، شماره شبا یا شماره کارت باید تکمیل شود."),
			).toBeInTheDocument();
		});

		const submitBtn = screen.getByRole("button", { name: "ثبت حساب" });
		expect(submitBtn).toBeDisabled();
	});

	it("validates IBAN length (must be 24 digits) and card number length (16 digits)", async () => {
		renderModal({ editing: null });

		const bankInput = screen.getByPlaceholderText("نام بانک");
		const holderInput = screen.getByPlaceholderText("نام صاحب حساب");
		fireEvent.change(bankInput, { target: { value: "بانک ملی" } });
		fireEvent.change(holderInput, { target: { value: "علی رضایی" } });

		// Segmented inputs: first 4 inputs with placeholder "••••" are card number;
		// "••" inputs are IBAN first and last segments
		const twoDotInputs = screen.getAllByPlaceholderText("••");
		const ibanFirstSegment = twoDotInputs[0];
		fireEvent.change(ibanFirstSegment, { target: { value: "12" } });

		await waitFor(() => {
			expect(screen.getByText("شماره شبا باید با IR و 24 رقم وارد شود")).toBeInTheDocument();
		});

		const fourDotInputs = screen.getAllByPlaceholderText("••••");
		const cardFirstSegment = fourDotInputs[0];
		fireEvent.change(cardFirstSegment, { target: { value: "6037" } });

		await waitFor(() => {
			expect(screen.getByText("شماره کارت باید 16 رقم باشد")).toBeInTheDocument();
		});

		expect(screen.getByRole("button", { name: "ثبت حساب" })).toBeDisabled();
	});

	it("submits valid create payload with IBAN, card number, and account number, then refreshes list", async () => {
		vi.mocked(createBankAccount).mockResolvedValue({
			...mockAccount,
			id: 51,
		} as any);

		const { onClose, onSaved } = renderModal({ editing: null });

		fireEvent.change(screen.getByPlaceholderText("نام بانک"), { target: { value: "بانک تجارت" } });
		fireEvent.change(screen.getByPlaceholderText("نام صاحب حساب"), { target: { value: "شرکت تجارت نوین" } });
		fireEvent.change(screen.getByPlaceholderText("شماره حساب"), { target: { value: "987654321" } });

		// Distribute full 16-digit card number
		const cardFirstSegment = screen.getAllByPlaceholderText("••••")[0];
		fireEvent.change(cardFirstSegment, { target: { value: "5859831122334455" } });

		// Distribute full 24-digit IBAN
		const ibanFirstSegment = screen.getAllByPlaceholderText("••")[0];
		fireEvent.change(ibanFirstSegment, { target: { value: "120180000000000987654321" } });

		const submitBtn = screen.getByRole("button", { name: "ثبت حساب" });
		await waitFor(() => {
			expect(submitBtn).toBeEnabled();
		});

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createBankAccount).toHaveBeenCalledWith({
				service: 3,
				company: 25,
				bank_name: "بانک تجارت",
				account_holder_name: "شرکت تجارت نوین",
				account_number: "987654321",
				card_number: "5859831122334455",
				iban: "IR120180000000000987654321",
				contract_order: null,
			});
			expect(window.$message?.success).toHaveBeenCalledWith("با موفقیت ثبت شد");
			expect(onSaved).toHaveBeenCalled();
			expect(onClose).toHaveBeenCalled();
		});
	});

	it("renders edit modal with populated fields and updates existing account", async () => {
		vi.mocked(updateBankAccount).mockResolvedValue({
			...mockAccount,
			bank_name: "بانک ملت شعبه مرکزی",
		} as any);

		const { onClose, onSaved } = renderModal({ editing: mockAccount });

		expect(screen.getByText("ویرایش حساب", { selector: ".ant-modal-title" })).toBeInTheDocument();
		expect(screen.getByDisplayValue("بانک ملت")).toBeInTheDocument();
		expect(screen.getByDisplayValue("شرکت نمونه")).toBeInTheDocument();
		expect(screen.getByDisplayValue("1234567890")).toBeInTheDocument();

		const bankInput = screen.getByDisplayValue("بانک ملت");
		fireEvent.change(bankInput, { target: { value: "بانک ملت شعبه مرکزی" } });

		const submitBtn = screen.getByRole("button", { name: "ثبت حساب" });
		await waitFor(() => {
			expect(submitBtn).toBeEnabled();
		});

		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(updateBankAccount).toHaveBeenCalledWith(
				50,
				expect.objectContaining({
					service: 3,
					company: 25,
					bank_name: "بانک ملت شعبه مرکزی",
					contract_order: 1,
				}),
			);
			expect(window.$message?.success).toHaveBeenCalledWith("با موفقیت ویرایش شد");
			expect(onSaved).toHaveBeenCalled();
			expect(onClose).toHaveBeenCalled();
		});
	});

	it("resets form values when clicking reset button", async () => {
		renderModal({ editing: null });

		const bankInput = screen.getByPlaceholderText("نام بانک");
		fireEvent.change(bankInput, { target: { value: "بانک تست" } });
		expect(bankInput).toHaveValue("بانک تست");

		const resetBtn = screen.getByRole("button", { name: "پاکسازی فرم" });
		await waitFor(() => {
			expect(resetBtn).toBeEnabled();
		});

		fireEvent.click(resetBtn);

		await waitFor(() => {
			expect(bankInput).toHaveValue("");
		});
	});

	it("calls onClose when modal close button is clicked", () => {
		const { onClose } = renderModal({ editing: null });

		const closeBtn = screen.getByRole("button", { name: "Close" });
		fireEvent.click(closeBtn);

		expect(onClose).toHaveBeenCalledTimes(1);
	});
});
