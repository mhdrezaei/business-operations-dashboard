import type { CompanyProfileFormValues } from "../../model/company-profile.form.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ServiceCompanyLoaderSection } from "./ServiceCompanyLoaderSection";
import "#src/locales";

const mockAccessState = {
	permittedServiceIds: [1, 2, 3],
	permittedCompanyTypes: [
		{ key: "CP", value: "محتوا (CP)" },
		{ key: "COLLOCATION", value: "کولوکیشن" },
	],
	canCreate: true,
	canUpdate: true,
	canView: true,
	visibleCards: ["all"],
};

vi.mock("#src/hooks", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
		useAccess: () => ({
			getPermittedServiceIds: () => mockAccessState.permittedServiceIds,
			getPermittedCompanyTypes: () => mockAccessState.permittedCompanyTypes,
			hasDomainPermissionByServiceId: (_domain: string, action: string) => {
				if (action === "create")
					return mockAccessState.canCreate;
				if (action === "update")
					return mockAccessState.canUpdate;
				if (action === "view")
					return mockAccessState.canView;
				return true;
			},
			hasCompanyCardAccess: (_card: string) => mockAccessState.visibleCards.includes("all"),
		}),
	};
});

// Mock child modals
vi.mock("./CompanyCreateModal", () => ({
	default: ({ open, onClose, onCreated }: any) =>
		open ? (
			<div data-testid="company-create-modal">
				<span>مودال ایجاد شرکت</span>
				<button type="button" onClick={() => onCreated(999)}>تأیید ایجاد</button>
				<button type="button" onClick={onClose}>بستن ایجاد</button>
			</div>
		) : null,
}));

vi.mock("./CompanyRenameModal", () => ({
	default: ({ open, onClose, onRenamed, onDeleted }: any) =>
		open ? (
			<div data-testid="company-rename-modal">
				<span>مودال تغییر نام</span>
				<button type="button" onClick={() => onRenamed("نام جدید", null)}>تأیید تغییر نام</button>
				<button type="button" onClick={onDeleted}>تأیید حذف</button>
				<button type="button" onClick={onClose}>بستن تغییر نام</button>
			</div>
		) : null,
}));

vi.mock("../../sections/company-data-copy/ui/CompanyDataCopyModal", () => ({
	default: ({ open, onClose, onCopied }: any) =>
		open ? (
			<div data-testid="company-data-copy-modal">
				<span>مودال کپی اطلاعات</span>
				<button type="button" onClick={onCopied}>تأیید کپی</button>
				<button type="button" onClick={onClose}>بستن کپی</button>
			</div>
		) : null,
}));

function FormSpy({ onChange }: { onChange?: (values: CompanyProfileFormValues) => void }) {
	const values = useWatch<CompanyProfileFormValues>();
	React.useEffect(() => {
		onChange?.(values as CompanyProfileFormValues);
	}, [values, onChange]);
	return null;
}

function TestHarness({
	initialValues,
	onFormChange,
	onCompanyDataCopied,
}: {
	initialValues?: Partial<CompanyProfileFormValues>
	onFormChange?: (values: CompanyProfileFormValues) => void
	onCompanyDataCopied?: () => void
}) {
	const methods = useForm<CompanyProfileFormValues>({
		defaultValues: {
			serviceId: null,
			companyType: null,
			colocationMode: "PARTNER",
			companyId: null,
			companyProfile: null,
			...initialValues,
		},
	});

	return (
		<FormProvider {...methods}>
			<FormSpy onChange={onFormChange} />
			<ServiceCompanyLoaderSection onCompanyDataCopied={onCompanyDataCopied} />
		</FormProvider>
	);
}

describe("serviceCompanyLoaderSection", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, staleTime: Infinity, gcTime: 0 },
			},
		});

		mockAccessState.permittedServiceIds = [1, 2, 3];
		mockAccessState.permittedCompanyTypes = [
			{ key: "CP", value: "محتوا (CP)" },
			{ key: "COLLOCATION", value: "کولوکیشن" },
		];
		mockAccessState.canCreate = true;
		mockAccessState.canUpdate = true;
		mockAccessState.canView = true;
		mockAccessState.visibleCards = ["all"];

		// Seed services
		queryClient.setQueryData(["common", "services"], {
			results: [
				{ id: 1, name: "Traffic Service", code: "traffic" },
				{ id: 2, name: "Telecom Frame", code: "telecom_frame" },
				{ id: 3, name: "SMS Service", code: "sms" },
				{ id: 4, name: "Forbidden Service", code: "forbidden" },
			],
		});

		// Seed companies for service 1 (traffic)
		queryClient.setQueryData(["common", "companies", { serviceId: 1 }], {
			results: [
				{ id: 101, name: "Traffic Partner 1", service: 1, company_type: "CP" },
				{ id: 102, name: "Traffic Coloc 1", service: 1, company_type: "COLLOCATION" },
				{ id: 999, name: "New Created Co", service: 1, company_type: "CP" },
			],
		});

		// Seed datacenters for traffic datacenter mode
		queryClient.setQueryData(["contracts", "trafficDatacenters"], [
			{ id: 501, name: "Datacenter Alpha" },
			{ id: 502, name: "Datacenter Beta" },
		]);
	});

	function renderComponent(
		initialValues?: Partial<CompanyProfileFormValues>,
		onFormChange?: (values: CompanyProfileFormValues) => void,
		onCompanyDataCopied?: () => void,
	) {
		return render(
			<ConfigProvider>
				<App>
					<QueryClientProvider client={queryClient}>
						<TestHarness
							initialValues={initialValues}
							onFormChange={onFormChange}
							onCompanyDataCopied={onCompanyDataCopied}
						/>
					</QueryClientProvider>
				</App>
			</ConfigProvider>,
		);
	}

	it("renders filters and toggles accordion collapse", () => {
		const { container } = renderComponent();

		expect(screen.getByText("انتخاب شرکت")).toBeInTheDocument();
		expect(container.querySelector(".company-profile-filter-content")).toBeInTheDocument();

		// Click heading to collapse
		const heading = container.querySelector(".basic-table-filter-heading");
		expect(heading).toBeInTheDocument();
		fireEvent.click(heading!);

		expect(container.querySelector(".basic-table-shell--collapsed")).toBeInTheDocument();
		expect(container.querySelector(".company-profile-filter-content")).not.toBeInTheDocument();

		// Click toggle button to expand
		const toggleBtn = container.querySelector(".basic-table-filter-toggle");
		expect(toggleBtn).toBeInTheDocument();
		fireEvent.click(toggleBtn!);

		expect(container.querySelector(".basic-table-shell--collapsed")).not.toBeInTheDocument();
		expect(container.querySelector(".company-profile-filter-content")).toBeInTheDocument();
	});

	it("shows companyType select conditionally when service requires it", async () => {
		renderComponent({ serviceId: 1 });
		expect(screen.getByText("نوع شرکت")).toBeInTheDocument();
	});

	it("renders colocation mode and datacenter options when traffic collocation is selected", async () => {
		renderComponent({
			serviceId: 1,
			companyType: "COLLOCATION",
			colocationMode: "DATACENTER",
		});

		expect(screen.getByText("مدیریت کولوکیشن")).toBeInTheDocument();
		expect(screen.getByText("ایجاد دیتاسنتر جدید")).toBeInTheDocument();
		expect(screen.getByText("ویرایش نام دیتاسنتر")).toBeInTheDocument();
	});

	it("disables or hides action buttons based on RBAC permissions", () => {
		mockAccessState.canCreate = false;
		mockAccessState.canUpdate = false;
		mockAccessState.visibleCards = [];

		renderComponent({ serviceId: 1, companyType: "CP", companyId: 101 });

		expect(screen.queryByText("ایجاد شرکت جدید")).not.toBeInTheDocument();
		expect(screen.queryByText("ویرایش نام شرکت")).not.toBeInTheDocument();
		expect(screen.queryByText("کپی اطلاعات")).not.toBeInTheDocument();
	});

	it("opens CompanyCreateModal when clicking create button and handles creation", async () => {
		let updatedCompanyId: number | null = null;
		renderComponent(
			{ serviceId: 1, companyType: "CP" },
			(values) => {
				updatedCompanyId = values.companyId;
			},
		);

		const createBtn = screen.getByRole("button", { name: /ایجاد شرکت جدید/ });
		expect(createBtn).toBeEnabled();

		fireEvent.click(createBtn);

		expect(screen.getByTestId("company-create-modal")).toBeInTheDocument();

		// Click create inside mock modal
		fireEvent.click(screen.getByText("تأیید ایجاد"));

		await waitFor(() => {
			expect(updatedCompanyId).toBe(999);
			expect(screen.queryByTestId("company-create-modal")).not.toBeInTheDocument();
		});
	});

	it("opens CompanyRenameModal and handles rename & delete callbacks", async () => {
		let currentCompanyId: number | null = 101;
		renderComponent(
			{ serviceId: 1, companyType: "CP", companyId: 101 },
			(values) => {
				currentCompanyId = values.companyId;
			},
		);

		const renameBtn = screen.getByRole("button", { name: /ویرایش نام شرکت/ });
		expect(renameBtn).toBeEnabled();

		fireEvent.click(renameBtn);
		expect(screen.getByTestId("company-rename-modal")).toBeInTheDocument();

		// Test delete callback
		fireEvent.click(screen.getByText("تأیید حذف"));

		await waitFor(() => {
			expect(currentCompanyId).toBeNull();
			expect(screen.queryByTestId("company-rename-modal")).not.toBeInTheDocument();
		});
	});

	it("opens CompanyDataCopyModal and triggers onCompanyDataCopied callback", async () => {
		const onCompanyDataCopied = vi.fn();
		renderComponent(
			{ serviceId: 1, companyType: "CP", companyId: 101 },
			undefined,
			onCompanyDataCopied,
		);

		const copyBtn = screen.getByRole("button", { name: /کپی اطلاعات/ });
		expect(copyBtn).toBeEnabled();

		fireEvent.click(copyBtn);
		expect(screen.getByTestId("company-data-copy-modal")).toBeInTheDocument();

		fireEvent.click(screen.getByText("تأیید کپی"));

		expect(onCompanyDataCopied).toHaveBeenCalled();
	});
});
