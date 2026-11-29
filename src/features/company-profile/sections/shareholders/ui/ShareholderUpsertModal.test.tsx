import type { ShareholderDto } from "../model/shareholders.types";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createShareholder, updateShareholder } from "../../../api/shareholders.api";
import ShareholderUpsertModal from "./ShareholderUpsertModal";
import "#src/locales";

vi.mock("../../../api/shareholders.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		createShareholder: vi.fn(),
		updateShareholder: vi.fn(),
	};
});

describe("shareholderUpsertModal", () => {
	const mockShareholder: ShareholderDto = {
		id: 10,
		company: 15,
		service: 2,
		full_name: "سرمایه‌گذاری امین",
		national_id: "10101010101",
		ownership_percent: 35.5,
		note: "سهامدار عمده حقوقی",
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
		mode?: "create" | "edit"
		initial?: ShareholderDto | null
		onClose?: () => void
		onSaved?: () => void
	} = {}) {
		const {
			open = true,
			mode = "create",
			initial = null,
			onClose = vi.fn(),
			onSaved = vi.fn(),
		} = props;

		return {
			onClose,
			onSaved,
			...render(
				<ConfigProvider>
					<App>
						<ShareholderUpsertModal
							open={open}
							mode={mode}
							serviceId={2}
							companyId={15}
							initial={initial}
							onClose={onClose}
							onSaved={onSaved}
						/>
					</App>
				</ConfigProvider>,
			),
		};
	}

	it("renders create modal with empty fields and default submit text", () => {
		renderModal({ mode: "create" });

		expect(screen.getByText("ثبت سهامدار", { selector: ".ant-modal-title" })).toBeInTheDocument();
		expect(screen.getByPlaceholderText("نام و نام خانوادگی")).toHaveValue("");
		expect(screen.getByPlaceholderText("شناسه ملی")).toHaveValue("");
		expect(screen.getByPlaceholderText("مثلاً 25")).toHaveValue("");
		expect(screen.getByLabelText("یادداشت")).toHaveValue("");
		expect(screen.getByRole("button", { name: "ثبت سهامدار" })).toBeInTheDocument();
	});

	it("shows validation error when full_name is empty on submit", async () => {
		renderModal({ mode: "create" });

		// Make form dirty by typing in national_id, but keeping full_name empty
		const nationalIdInput = screen.getByPlaceholderText("شناسه ملی");
		fireEvent.change(nationalIdInput, { target: { value: "123456" } });

		const submitBtn = screen.getByRole("button", { name: "ثبت سهامدار" });
		expect(submitBtn).toBeEnabled();
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(screen.getByText("نام سهامدار الزامی است")).toBeInTheDocument();
		});

		expect(createShareholder).not.toHaveBeenCalled();
	});

	it("shows validation error when ownership_percent is not a valid number", async () => {
		renderModal({ mode: "create" });

		const nameInput = screen.getByPlaceholderText("نام و نام خانوادگی");
		const percentInput = screen.getByPlaceholderText("مثلاً 25");

		fireEvent.change(nameInput, { target: { value: "شرکت پارس" } });
		fireEvent.change(percentInput, { target: { value: "صددرصد" } }); // Non-numeric

		const submitBtn = screen.getByRole("button", { name: "ثبت سهامدار" });
		expect(submitBtn).toBeEnabled();
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(screen.getByText("مقدار عددی برای «درصد مالکیت» معتبر نیست.")).toBeInTheDocument();
		});

		expect(createShareholder).not.toHaveBeenCalled();
	});

	it("submits valid create payload, calls callbacks, and closes modal", async () => {
		vi.mocked(createShareholder).mockResolvedValue({
			...mockShareholder,
			id: 11,
		} as any);

		const { onClose, onSaved } = renderModal({ mode: "create" });

		const nameInput = screen.getByPlaceholderText("نام و نام خانوادگی");
		const nationalIdInput = screen.getByPlaceholderText("شناسه ملی");
		const percentInput = screen.getByPlaceholderText("مثلاً 25");
		const noteInput = screen.getByLabelText("یادداشت");

		fireEvent.change(nameInput, { target: { value: "شرکت آریا تک" } });
		fireEvent.change(nationalIdInput, { target: { value: "14009876543" } });
		fireEvent.change(percentInput, { target: { value: "40" } });
		fireEvent.change(noteInput, { target: { value: "سهامدار استراتژیک" } });

		const submitBtn = screen.getByRole("button", { name: "ثبت سهامدار" });
		expect(submitBtn).toBeEnabled();
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createShareholder).toHaveBeenCalledWith({
				service: 2,
				company: 15,
				full_name: "شرکت آریا تک",
				national_id: "14009876543",
				ownership_percent: 40,
				note: "سهامدار استراتژیک",
			});
			expect(onSaved).toHaveBeenCalled();
			expect(onClose).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("با موفقیت ذخیره شد");
		});
	});

	it("renders edit modal with initial data and updates existing shareholder on submit", async () => {
		vi.mocked(updateShareholder).mockResolvedValue({
			...mockShareholder,
			ownership_percent: 50,
		} as any);

		const { onClose, onSaved } = renderModal({ mode: "edit", initial: mockShareholder });

		expect(screen.getByText("ویرایش سهامدار", { selector: ".ant-modal-title" })).toBeInTheDocument();
		expect(screen.getByDisplayValue("سرمایه‌گذاری امین")).toBeInTheDocument();
		expect(screen.getByDisplayValue("10101010101")).toBeInTheDocument();
		expect(screen.getByDisplayValue("35.5")).toBeInTheDocument();
		expect(screen.getByDisplayValue("سهامدار عمده حقوقی")).toBeInTheDocument();

		const percentInput = screen.getByDisplayValue("35.5");
		fireEvent.change(percentInput, { target: { value: "50" } });

		const submitBtn = screen.getByRole("button", { name: "اعمال تغییرات" });
		expect(submitBtn).toBeEnabled();
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(updateShareholder).toHaveBeenCalledWith(
				10,
				expect.objectContaining({
					service: 2,
					company: 15,
					full_name: "سرمایه‌گذاری امین",
					ownership_percent: 50,
				}),
			);
			expect(onSaved).toHaveBeenCalled();
			expect(onClose).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("با موفقیت ذخیره شد");
		});
	});

	it("shows error toast when submission API throws an error", async () => {
		vi.mocked(createShareholder).mockRejectedValue(new Error("Server error"));

		renderModal({ mode: "create" });

		const nameInput = screen.getByPlaceholderText("نام و نام خانوادگی");
		fireEvent.change(nameInput, { target: { value: "شرکت ناموفق" } });

		const submitBtn = screen.getByRole("button", { name: "ثبت سهامدار" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(window.$message?.error).toHaveBeenCalledWith("در حال حاضر مشکلی وجود دارد");
		});
	});

	it("calls onClose when modal close button is clicked", () => {
		const { onClose } = renderModal({ mode: "create" });

		const closeBtn = screen.getByRole("button", { name: "Close" });
		fireEvent.click(closeBtn);

		expect(onClose).toHaveBeenCalledTimes(1);
	});
});
