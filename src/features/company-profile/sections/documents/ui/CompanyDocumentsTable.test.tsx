import type { CompanyProfileFormValues } from "../../../model/company-profile.form.types";
import type { CompanyDocumentDto } from "../model/company-documents.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	createCompanyDocument,
	deleteCompanyDocument,
	downloadCompanyDocument,
	getCompanyDocument,
	listCompanyDocuments,
	updateCompanyDocument,
} from "../../../api/documents.api";
import CompanyDocumentsTable from "./CompanyDocumentsTable";
import "#src/locales";

const mockAccessState = {
	canAccessCard: true,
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
			hasCompanyCardAccess: () => mockAccessState.canAccessCard,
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

vi.mock("../../../api/documents.api", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		listCompanyDocuments: vi.fn(),
		getCompanyDocument: vi.fn(),
		createCompanyDocument: vi.fn(),
		updateCompanyDocument: vi.fn(),
		deleteCompanyDocument: vi.fn(),
		downloadCompanyDocument: vi.fn(),
	};
});

function TableTestHarness({ serviceId = 4, companyId = 22 }: { serviceId?: number, companyId?: number }) {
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
			<CompanyDocumentsTable serviceId={serviceId} companyId={companyId} />
		</FormProvider>
	);
}

describe("companyDocumentsTable", () => {
	let queryClient: QueryClient;

	const mockDocuments: CompanyDocumentDto[] = [
		{
			id: 1,
			company: 22,
			service: 4,
			doc_type: "ARTICLES_OF_ASSOCIATION",
			verification_status: "VERIFIED",
			original_filename: "statute.pdf",
			size: 2048,
			valid_from: "2024-03-20",
			valid_until: "2026-03-20",
			file: "/media/docs/statute.pdf",
		},
		{
			id: 2,
			company: 22,
			service: 4,
			doc_type: "LOGO",
			verification_status: "PENDING",
			original_filename: "company-logo.png",
			size: 1024,
			valid_from: null,
			valid_until: null,
			file: "/media/docs/logo.png",
		},
	];

	beforeEach(() => {
		vi.clearAllMocks();
		mockAccessState.canAccessCard = true;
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

		vi.mocked(listCompanyDocuments).mockResolvedValue({
			count: mockDocuments.length,
			next: null,
			previous: null,
			results: mockDocuments,
		} as any);
	});

	function renderTable() {
		return render(
			<ConfigProvider>
				<App>
					<QueryClientProvider client={queryClient}>
						<TableTestHarness serviceId={4} companyId={22} />
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders access denied message when documents card access is disabled", () => {
		mockAccessState.canAccessCard = false;
		renderTable();

		expect(screen.getByText("کارت مدارک برای این کاربر فعال نیست.")).toBeInTheDocument();
		expect(screen.queryByText("مدارک شرکت")).not.toBeInTheDocument();
	});

	it("fetches and renders documents list with localized doc_type and verification_status", async () => {
		renderTable();

		expect(screen.getByText("مدارک شرکت")).toBeInTheDocument();

		await waitFor(() => {
			expect(listCompanyDocuments).toHaveBeenCalledWith(
				expect.objectContaining({
					company: 22,
					page: 1,
					page_size: 10,
				}),
			);
		}, { timeout: 5000 });

		await waitFor(() => {
			expect(screen.getByText("statute.pdf")).toBeInTheDocument();
			expect(screen.getByText("company-logo.png")).toBeInTheDocument();
		}, { timeout: 5000 });

		expect(screen.getByText("اساسنامه")).toBeInTheDocument();
		expect(screen.getByText("تایید شده")).toBeInTheDocument();
		expect(screen.getByText("لوگوی شرکت")).toBeInTheDocument();
		expect(screen.getByText("در انتظار")).toBeInTheDocument();
		expect(screen.getByText("2048")).toBeInTheDocument();
	}, 15000);

	it("triggers downloadCompanyDocument when download button is clicked and handles errors", async () => {
		vi.mocked(downloadCompanyDocument).mockResolvedValueOnce(undefined as any);
		renderTable();

		await waitFor(() => {
			expect(screen.getByText("statute.pdf")).toBeInTheDocument();
		}, { timeout: 5000 });

		const downloadButtons = screen.getAllByRole("button", { name: /دانلود/ });
		fireEvent.click(downloadButtons[0]);

		await waitFor(() => {
			expect(downloadCompanyDocument).toHaveBeenCalledWith(mockDocuments[0]);
		});

		// Error path
		vi.mocked(downloadCompanyDocument).mockRejectedValueOnce(new Error("Download failed"));
		fireEvent.click(downloadButtons[1]);

		await waitFor(() => {
			expect(window.$message?.error).toHaveBeenCalled();
		});
	}, 15000);

	it("opens create modal, uploads file, and submits FormData to createCompanyDocument", async () => {
		vi.mocked(createCompanyDocument).mockResolvedValue(mockDocuments[0] as any);
		renderTable();

		const addBtn = screen.getByRole("button", { name: /ثبت مدرک/ });
		fireEvent.click(addBtn);

		await waitFor(() => {
			expect(screen.getByText("ثبت مدرک", { selector: ".ant-modal-title" })).toBeInTheDocument();
		});

		const file = new File(["pdf-bytes"], "new-doc.pdf", { type: "application/pdf" });
		const fileInput = document.querySelector("input[type=\"file\"]") as HTMLInputElement;
		fireEvent.change(fileInput, { target: { files: [file] } });

		const saveBtn = screen.getByRole("button", { name: "ذخیره" });
		await waitFor(() => {
			expect(saveBtn).toBeEnabled();
		});

		fireEvent.click(saveBtn);

		await waitFor(() => {
			expect(createCompanyDocument).toHaveBeenCalledTimes(1);
			const fd = vi.mocked(createCompanyDocument).mock.calls[0][0] as FormData;
			expect(fd).toBeInstanceOf(FormData);
			expect(fd.get("service")).toBe("4");
			expect(fd.get("company")).toBe("22");
			expect(fd.get("file")).toBe(file);
			expect(window.$message?.success).toHaveBeenCalledWith("ثبت شد");
		});
	}, 15000);

	it("opens edit modal and updates existing document via FormData", async () => {
		vi.mocked(getCompanyDocument).mockResolvedValue(mockDocuments[0] as any);
		vi.mocked(updateCompanyDocument).mockResolvedValue(mockDocuments[0] as any);
		renderTable();

		await waitFor(() => {
			expect(screen.getByText("statute.pdf")).toBeInTheDocument();
		}, { timeout: 5000 });

		const editButtons = screen.getAllByRole("button", { name: /ویرایش/ });
		fireEvent.click(editButtons[0]);

		await waitFor(() => {
			expect(screen.getByText("ویرایش مدرک", { selector: ".ant-modal-title" })).toBeInTheDocument();
			expect(getCompanyDocument).toHaveBeenCalledWith(1);
			expect(screen.queryByText("در حال بارگذاری...")).not.toBeInTheDocument();
		});

		const replacementFile = new File(["updated"], "updated.pdf", { type: "application/pdf" });
		const fileInput = document.querySelector("input[type=\"file\"]") as HTMLInputElement;
		fireEvent.change(fileInput, { target: { files: [replacementFile] } });

		const saveBtn = screen.getByRole("button", { name: "ذخیره" });
		await waitFor(() => {
			expect(saveBtn).toBeEnabled();
		});

		fireEvent.click(saveBtn);

		await waitFor(() => {
			expect(updateCompanyDocument).toHaveBeenCalledWith(1, expect.any(FormData));
			const fd = vi.mocked(updateCompanyDocument).mock.calls[0][1] as FormData;
			expect(fd.get("file")).toBe(replacementFile);
			expect(window.$message?.success).toHaveBeenCalledWith("ذخیره شد");
		}, { timeout: 5000 });
	}, 30000);

	it("deletes document when confirmed in popconfirm", async () => {
		vi.mocked(deleteCompanyDocument).mockResolvedValue(undefined as any);
		renderTable();

		await waitFor(() => {
			expect(screen.getByText("statute.pdf")).toBeInTheDocument();
		}, { timeout: 5000 });

		const deleteButtons = screen.getAllByRole("button", { name: /حذف/ });
		fireEvent.click(deleteButtons[0]);

		await waitFor(() => {
			expect(screen.getByText("حذف شود؟")).toBeInTheDocument();
		}, { timeout: 5000 });

		const confirmBtn = screen.getByRole("button", { name: "بله" });
		fireEvent.click(confirmBtn);

		await waitFor(() => {
			expect(deleteCompanyDocument).toHaveBeenCalledWith(1);
			expect(window.$message?.success).toHaveBeenCalledWith("حذف شد");
		}, { timeout: 5000 });
	}, 30000);

	it("hides create, edit, and delete buttons when user lacks RBAC permissions", async () => {
		mockAccessState.canCreate = false;
		mockAccessState.canUpdate = false;
		mockAccessState.canDelete = false;

		renderTable();

		await waitFor(() => {
			expect(screen.getByText("statute.pdf")).toBeInTheDocument();
		}, { timeout: 5000 });

		expect(screen.queryByRole("button", { name: /ثبت مدرک/ })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /ویرایش/ })).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /حذف/ })).not.toBeInTheDocument();
		expect(screen.getAllByRole("button", { name: /دانلود/ }).length).toBe(2);
	}, 15000);
});
