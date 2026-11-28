import type { CompanyProfileFormValues } from "../model/company-profile.form.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { useFormContext } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { servicesQuery } from "../queries/company-profile.queries";
import CompanyProfilePage from "./CompanyProfilePage";
import "#src/locales";

vi.mock("../queries/company-profile.queries", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		servicesQuery: vi.fn(),
	};
});

vi.mock("../shared/ui/ServiceCompanyLoaderSection", () => ({
	ServiceCompanyLoaderSection: ({ onCompanyDataCopied }: { onCompanyDataCopied?: () => void }) => {
		const { setValue } = useFormContext<CompanyProfileFormValues>();
		return (
			<div data-testid="loader-section">
				<button
					type="button"
					onClick={() => {
						setValue("serviceId", 1);
						setValue("companyType", "CP");
						setValue("colocationMode", "PARTNER");
						setValue("companyId", 10);
					}}
				>
					انتخاب سرویس و شرکت
				</button>
				<button
					type="button"
					onClick={() => {
						setValue("serviceId", 2);
						setValue("companyType", null);
						setValue("colocationMode", "DATACENTER");
						setValue("companyId", 20);
					}}
				>
					انتخاب حالت دیتاسنتر
				</button>
				<button type="button" onClick={() => onCompanyDataCopied?.()}>
					کپی موفق داده‌ها
				</button>
			</div>
		);
	},
}));

vi.mock("../shared/ui/CompanyContractsCard", () => ({
	default: ({
		serviceId,
		serviceCode,
		companyType,
		companyId,
	}: {
		serviceId: number
		serviceCode: string
		companyType?: string | null
		companyId: number
	}) => (
		<div
			data-testid="company-contracts-card"
			data-service-id={serviceId}
			data-service-code={serviceCode}
			data-company-type={companyType ?? ""}
			data-company-id={companyId}
		>
			کارت قراردادها
		</div>
	),
}));

vi.mock("../shared/ui/CompanyProfileAccordion", () => ({
	default: ({ revision }: { revision?: number }) => (
		<div data-testid="company-profile-accordion" data-revision={revision ?? 0}>
			آکاردئون پروفایل شرکت
		</div>
	),
}));

describe("companyProfilePage", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		vi.clearAllMocks();
		queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, gcTime: 0 },
			},
		});

		vi.mocked(servicesQuery).mockReturnValue({
			queryKey: ["contracts", "services"],
			queryFn: async () => ({
				count: 2,
				next: null,
				previous: null,
				results: [
					{ id: 1, name: "پیامک", code: "SMS" },
					{ id: 2, name: "ترافیک کولوکیشن", code: "traffic" },
				],
			}),
			staleTime: 60000,
		} as any);
	});

	function renderPage() {
		return render(
			<QueryClientProvider client={queryClient}>
				<CompanyProfilePage />
			</QueryClientProvider>,
		);
	}

	it("renders only loader section initially when no company is selected", () => {
		renderPage();

		expect(screen.getByTestId("loader-section")).toBeInTheDocument();
		expect(screen.queryByTestId("company-contracts-card")).not.toBeInTheDocument();
		expect(screen.queryByTestId("company-profile-accordion")).not.toBeInTheDocument();
		expect(
			screen.queryByText("در این حالت فقط عملیات ایجاد، ویرایش و حذف نام دیتاسنتر فعال است."),
		).not.toBeInTheDocument();
	});

	it("renders CompanyContractsCard and CompanyProfileAccordion when service and company are selected", async () => {
		renderPage();

		fireEvent.click(screen.getByRole("button", { name: "انتخاب سرویس و شرکت" }));

		await waitFor(() => {
			const contractsCard = screen.getByTestId("company-contracts-card");
			expect(contractsCard).toBeInTheDocument();
			expect(contractsCard).toHaveAttribute("data-service-id", "1");
			expect(contractsCard).toHaveAttribute("data-service-code", "sms");
			expect(contractsCard).toHaveAttribute("data-company-type", "CP");
			expect(contractsCard).toHaveAttribute("data-company-id", "10");
		});

		const accordion = screen.getByTestId("company-profile-accordion");
		expect(accordion).toBeInTheDocument();
		expect(accordion).toHaveAttribute("data-revision", "0");
	});

	it("hides contracts card and accordion and shows datacenter guidance in DATACENTER mode", async () => {
		renderPage();

		fireEvent.click(screen.getByRole("button", { name: "انتخاب حالت دیتاسنتر" }));

		await waitFor(() => {
			expect(
				screen.getByText("در این حالت فقط عملیات ایجاد، ویرایش و حذف نام دیتاسنتر فعال است."),
			).toBeInTheDocument();
		});

		expect(screen.queryByTestId("company-contracts-card")).not.toBeInTheDocument();
		expect(screen.queryByTestId("company-profile-accordion")).not.toBeInTheDocument();
	});

	it("increments profileRevision passed to CompanyProfileAccordion after successful data copy", async () => {
		renderPage();

		fireEvent.click(screen.getByRole("button", { name: "انتخاب سرویس و شرکت" }));

		await waitFor(() => {
			expect(screen.getByTestId("company-profile-accordion")).toHaveAttribute("data-revision", "0");
		});

		fireEvent.click(screen.getByRole("button", { name: "کپی موفق داده‌ها" }));

		await waitFor(() => {
			expect(screen.getByTestId("company-profile-accordion")).toHaveAttribute("data-revision", "1");
		});

		fireEvent.click(screen.getByRole("button", { name: "کپی موفق داده‌ها" }));

		await waitFor(() => {
			expect(screen.getByTestId("company-profile-accordion")).toHaveAttribute("data-revision", "2");
		});
	});
});
