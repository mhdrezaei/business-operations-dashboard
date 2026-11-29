import type { CompanyPersonDto } from "../model/company-people.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createCompanyPerson, getCompanyPerson, updateCompanyPerson } from "../../../api/key-people.api";
import CompanyPeopleModal from "./CompanyPeopleModal";
import "#src/locales";

vi.mock("../../../api/key-people.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		getCompanyPerson: vi.fn(),
		createCompanyPerson: vi.fn(),
		updateCompanyPerson: vi.fn(),
	};
});

describe("companyPeopleModal", () => {
	let queryClient: QueryClient;

	const mockPersonDetail: CompanyPersonDto = {
		id: 55,
		company: 10,
		service: 1,
		role: "CEO",
		full_name: "سهراب سپهری",
		is_signatory: true,
		national_id: "0012345678",
		title: "مدیر عامل",
		gender: "MALE",
		official_gazette_number: "98765",
		official_gazette_date: "2024-01-01T00:00:00Z",
		role_slot_group: "signatories",
		role_slot_index: 1,
		contract_order: 1,
		phone: ["09121112233"],
		email: ["sohrab@example.com"],
	};

	beforeEach(() => {
		vi.clearAllMocks();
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
	});

	function renderModal(props: {
		open?: boolean
		personId?: number | null
		onClose?: () => void
		onUpdated?: () => void
	} = {}) {
		const {
			open = true,
			personId = null,
			onClose = vi.fn(),
			onUpdated = vi.fn(),
		} = props;

		return {
			onClose,
			onUpdated,
			...render(
				<ConfigProvider>
					<App>
						<QueryClientProvider client={queryClient}>
							<CompanyPeopleModal
								open={open}
								companyId={10}
								serviceId={1}
								personId={personId}
								onClose={onClose}
								onUpdated={onUpdated}
							/>
						</QueryClientProvider>
					</App>
				</ConfigProvider>,
			),
		};
	}

	it("renders create modal with empty fields and default submit text", () => {
		renderModal({ personId: null });

		expect(screen.getByText("ثبت شخص", { selector: ".ant-modal-title" })).toBeInTheDocument();
		expect(screen.getByPlaceholderText("نام و نام خانوادگی")).toHaveValue("");
		expect(screen.getByPlaceholderText("شناسه ملی")).toHaveValue("");
		expect(screen.getByPlaceholderText("تلفن")).toHaveValue("");
		expect(screen.getByPlaceholderText("ایمیل")).toHaveValue("");
		expect(screen.getByRole("button", { name: "ثبت شخص" })).toBeInTheDocument();
	});

	it("shows validation error and prevents submission when required name is empty", async () => {
		renderModal({ personId: null });

		const titleInput = screen.getByPlaceholderText("عنوان");
		fireEvent.change(titleInput, { target: { value: "مدیر" } });

		const submitBtn = screen.getByRole("button", { name: "ثبت شخص" });
		expect(submitBtn).toBeEnabled();
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(screen.getByText("نام و نام خانوادگی الزامی است.")).toBeInTheDocument();
		});

		expect(createCompanyPerson).not.toHaveBeenCalled();
	});

	it("shows validation error when national id format is invalid", async () => {
		renderModal({ personId: null });

		const nameInput = screen.getByPlaceholderText("نام و نام خانوادگی");
		const nationalIdInput = screen.getByPlaceholderText("شناسه ملی");

		fireEvent.change(nameInput, { target: { value: "علی علوی" } });
		fireEvent.change(nationalIdInput, { target: { value: "12345" } }); // less than 10 digits

		const submitBtn = screen.getByRole("button", { name: "ثبت شخص" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(screen.getByText("شناسه ملی باید 10 رقم باشد")).toBeInTheDocument();
		});

		expect(createCompanyPerson).not.toHaveBeenCalled();
	});

	it("shows validation error when mobile phone format is invalid", async () => {
		renderModal({ personId: null });

		const nameInput = screen.getByPlaceholderText("نام و نام خانوادگی");
		const phoneInput = screen.getByPlaceholderText("تلفن");

		fireEvent.change(nameInput, { target: { value: "علی علوی" } });
		fireEvent.change(phoneInput, { target: { value: "02188888888" } }); // invalid mobile (not starting with 09)

		const submitBtn = screen.getByRole("button", { name: "ثبت شخص" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(screen.getByText("شماره تلفن باید با 09 شروع شود و 11 رقم باشد")).toBeInTheDocument();
		});

		expect(createCompanyPerson).not.toHaveBeenCalled();
	});

	it("submits valid create payload, calls callbacks, and closes modal", async () => {
		vi.mocked(createCompanyPerson).mockResolvedValue({
			...mockPersonDetail,
			id: 101,
		} as any);

		const { onClose, onUpdated } = renderModal({ personId: null });

		const nameInput = screen.getByPlaceholderText("نام و نام خانوادگی");
		const nationalIdInput = screen.getByPlaceholderText("شناسه ملی");
		const phoneInput = screen.getByPlaceholderText("تلفن");
		const emailInput = screen.getByPlaceholderText("ایمیل");
		const titleInput = screen.getByPlaceholderText("عنوان");

		fireEvent.change(nameInput, { target: { value: "داریوش اقبالی" } });
		fireEvent.change(nationalIdInput, { target: { value: "0012345678" } });
		fireEvent.change(phoneInput, { target: { value: "09129876543" } });
		fireEvent.change(emailInput, { target: { value: "darius@example.com" } });
		fireEvent.change(titleInput, { target: { value: "مشاور ارشد" } });

		const signatoryCheckbox = screen.getByRole("checkbox", { name: "صاحب امضا" });
		fireEvent.click(signatoryCheckbox);

		const submitBtn = screen.getByRole("button", { name: "ثبت شخص" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(createCompanyPerson).toHaveBeenCalledWith(
				expect.objectContaining({
					company: 10,
					service: 1,
					full_name: "داریوش اقبالی",
					national_id: "0012345678",
					is_signatory: true,
					title: "مشاور ارشد",
					phone: ["09129876543"],
					email: ["darius@example.com"],
				}),
			);
			expect(onUpdated).toHaveBeenCalled();
			expect(onClose).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("عملیات با موفقیت انجام شد");
		});
	});

	it("loads person details in edit mode and populates form fields", async () => {
		vi.mocked(getCompanyPerson).mockResolvedValue(mockPersonDetail as any);

		renderModal({ personId: 55 });

		await waitFor(() => {
			expect(screen.getByText("ویرایش شخص کلیدی", { selector: ".ant-modal-title" })).toBeInTheDocument();
			expect(screen.getByDisplayValue("سهراب سپهری")).toBeInTheDocument();
		});

		expect(screen.getByDisplayValue("0012345678")).toBeInTheDocument();
		expect(screen.getByDisplayValue("مدیر عامل")).toBeInTheDocument();
		expect(screen.getByDisplayValue("98765")).toBeInTheDocument();
		expect(screen.getByDisplayValue("09121112233")).toBeInTheDocument();
		expect(screen.getByDisplayValue("sohrab@example.com")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "اعمال تغییرات" })).toBeInTheDocument();
	});

	it("updates existing person on form submission in edit mode", async () => {
		vi.mocked(getCompanyPerson).mockResolvedValue(mockPersonDetail as any);
		vi.mocked(updateCompanyPerson).mockResolvedValue({
			...mockPersonDetail,
			title: "مدیر عامل و رئیس هیئت مدیره",
		} as any);

		const { onClose, onUpdated } = renderModal({ personId: 55 });

		await waitFor(() => {
			expect(screen.getByDisplayValue("مدیر عامل")).toBeInTheDocument();
		});

		const titleInput = screen.getByDisplayValue("مدیر عامل");
		fireEvent.change(titleInput, { target: { value: "مدیر عامل و رئیس هیئت مدیره" } });

		const submitBtn = screen.getByRole("button", { name: "اعمال تغییرات" });
		fireEvent.click(submitBtn);

		await waitFor(() => {
			expect(updateCompanyPerson).toHaveBeenCalledWith(
				55,
				expect.objectContaining({
					company: 10,
					service: 1,
					full_name: "سهراب سپهری",
					title: "مدیر عامل و رئیس هیئت مدیره",
					contract_order: 1,
				}),
			);
			expect(onUpdated).toHaveBeenCalled();
			expect(onClose).toHaveBeenCalled();
			expect(window.$message?.success).toHaveBeenCalledWith("عملیات با موفقیت انجام شد");
		});
	});

	it("allows adding and removing dynamic phone and email inputs", async () => {
		renderModal({ personId: null });

		// Add another phone input
		const addButtons = screen.getAllByText("افزودن");
		const addPhoneBtn = addButtons[0].closest("button")!;
		fireEvent.click(addPhoneBtn);

		await waitFor(() => {
			expect(screen.getAllByPlaceholderText("تلفن").length).toBe(2);
		});

		// Remove the added phone input
		const removeButtons = screen.getAllByRole("button", { name: "حذف" });
		fireEvent.click(removeButtons[0]);

		await waitFor(() => {
			expect(screen.getAllByPlaceholderText("تلفن").length).toBe(1);
		});
	});

	it("calls onClose when cancel button is clicked", () => {
		const { onClose } = renderModal({ personId: null });

		const cancelBtn = screen.getByRole("button", { name: "انصراف" });
		fireEvent.click(cancelBtn);

		expect(onClose).toHaveBeenCalledTimes(1);
	});
});
