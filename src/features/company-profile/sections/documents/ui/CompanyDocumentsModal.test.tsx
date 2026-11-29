import type { CompanyDocumentFormValues } from "../model/company-documents.types";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyCompanyDocumentValues } from "../model/company-documents.mappers";
import CompanyDocumentsModal from "./CompanyDocumentsModal";
import "#src/locales";

vi.mock("antd", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		Select: ({ options, value, onChange, placeholder, disabled, id }: any) => (
			<select
				id={id}
				role="combobox"
				aria-label={placeholder}
				value={value ?? ""}
				disabled={disabled}
				onChange={(e) => {
					const val = e.target.value;
					onChange?.(val || null);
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

describe("companyDocumentsModal", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	function renderModal(props: {
		open?: boolean
		loading?: boolean
		title?: string
		defaultValues?: CompanyDocumentFormValues
		disabled?: boolean
		onClose?: () => void
		onSubmit?: (values: CompanyDocumentFormValues) => void | Promise<void>
	} = {}) {
		const {
			open = true,
			loading = false,
			title = "ثبت مدرک",
			defaultValues = emptyCompanyDocumentValues,
			disabled = false,
			onClose = vi.fn(),
			onSubmit = vi.fn(),
		} = props;

		return {
			onClose,
			onSubmit,
			...render(
				<ConfigProvider>
					<App>
						<CompanyDocumentsModal
							open={open}
							loading={loading}
							title={title}
							defaultValues={defaultValues}
							disabled={disabled}
							onClose={onClose}
							onSubmit={onSubmit}
						/>
					</App>
				</ConfigProvider>,
			),
		};
	}

	it("renders modal with title, fields, and disabled save button initially", () => {
		renderModal({ title: "ثبت مدرک" });

		expect(screen.getByText("ثبت مدرک", { selector: ".ant-modal-title" })).toBeInTheDocument();
		expect(screen.getByText("نوع مدرک")).toBeInTheDocument();
		expect(screen.getByText("وضعیت تایید")).toBeInTheDocument();
		expect(screen.getByText("اعتبار از")).toBeInTheDocument();
		expect(screen.getByText("اعتبار تا")).toBeInTheDocument();
		expect(screen.getByText("فایل PDF")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: /انتخاب فایل/ })).toBeInTheDocument();

		const saveBtn = screen.getByRole("button", { name: "ذخیره" });
		expect(saveBtn).toBeDisabled();
	});

	it("changes file upload label and accept attribute when LOGO doc_type is selected", async () => {
		renderModal();

		const selects = screen.getAllByRole("combobox");
		const docTypeSelect = selects[0];

		fireEvent.change(docTypeSelect, { target: { value: "LOGO" } });

		await waitFor(() => {
			expect(screen.getByText("فایل لوگو")).toBeInTheDocument();
		});

		const fileInput = document.querySelector("input[type=\"file\"]") as HTMLInputElement;
		expect(fileInput).toHaveAttribute("accept", "image/svg+xml,image/png,.svg,.png");
	});

	it("uploads a file, selects options, and submits form values", async () => {
		const { onSubmit } = renderModal();

		const selects = screen.getAllByRole("combobox");
		fireEvent.change(selects[0], { target: { value: "ARTICLES_OF_ASSOCIATION" } });
		fireEvent.change(selects[1], { target: { value: "VERIFIED" } });

		const file = new File(["pdf-content"], "statute.pdf", { type: "application/pdf" });
		const fileInput = document.querySelector("input[type=\"file\"]") as HTMLInputElement;
		fireEvent.change(fileInput, { target: { files: [file] } });

		const saveBtn = screen.getByRole("button", { name: "ذخیره" });
		await waitFor(() => {
			expect(saveBtn).toBeEnabled();
		});

		fireEvent.click(saveBtn);

		await waitFor(() => {
			expect(onSubmit).toHaveBeenCalledWith(
				expect.objectContaining({
					doc_type: "ARTICLES_OF_ASSOCIATION",
					verification_status: "VERIFIED",
					file,
				}),
			);
		});
	});

	it("displays loading indicator when loading prop is true", () => {
		renderModal({ loading: true, title: "ویرایش مدرک" });

		expect(screen.getByText("ویرایش مدرک", { selector: ".ant-modal-title" })).toBeInTheDocument();
		expect(screen.getByText("در حال بارگذاری...")).toBeInTheDocument();
	});

	it("disables all controls and save button when disabled is true", () => {
		renderModal({
			disabled: true,
			defaultValues: {
				doc_type: "OTHER",
				verification_status: "PENDING",
				valid_from: "2025-01-01",
				valid_until: "2026-01-01",
				file: null,
			},
		});

		const selects = screen.getAllByRole("combobox");
		expect(selects[0]).toBeDisabled();
		expect(selects[1]).toBeDisabled();
		expect(screen.getByRole("button", { name: "ذخیره" })).toBeDisabled();
	});

	it("calls onClose when cancel button is clicked", () => {
		const { onClose } = renderModal();

		fireEvent.click(screen.getByRole("button", { name: "انصراف" }));
		expect(onClose).toHaveBeenCalledTimes(1);
	});
});
