import type { CompanyProfileFormValues } from "../../model/company-profile.form.types";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CompanyProfileAccordion from "./CompanyProfileAccordion";
import "#src/locales";

const mockResetTabScroll = vi.fn();
vi.mock("./use-company-tabs-scroll", () => ({
	// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
	useCompanyTabsScroll: () => ({
		containerRef: { current: null },
		resetTabScroll: mockResetTabScroll,
	}),
}));

const mockAccessState = {
	canViewCompanyProfile: true,
	allowedCards: [
		"company_public_profiles",
		"company_legal_profiles",
		"company_finance_profiles",
		"company_internal_profiles",
		"company_people",
		"company_shareholders",
		"company_bank_accounts",
		"company_documents",
	],
};

vi.mock("#src/hooks", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
		useAccess: () => ({
			hasDomainPermissionByServiceId: (domain: string, action: string) => {
				if (domain === "company_profile" && action === "view")
					return mockAccessState.canViewCompanyProfile;
				return true;
			},
			hasCompanyCardAccess: (card: string) => mockAccessState.allowedCards.includes(card),
		}),
	};
});

vi.mock("../../sections/company-info/ui/CompanyProfileAccordionPanel", () => ({
	default: (props: any) => (
		<div data-testid="company-info-panel" data-props={JSON.stringify(props)}>
			پنل اطلاعات شرکت
		</div>
	),
}));

vi.mock("../../sections/key-people/ui/CompanyPeoplePanel", () => ({
	default: () => <div data-testid="key-people-panel">پنل اشخاص کلیدی</div>,
}));

vi.mock("../../sections/shareholders/ui/ShareholdersPanel", () => ({
	default: () => <div data-testid="shareholders-panel">پنل سهامداران</div>,
}));

vi.mock("../../sections/bank-accounts/ui/BankAccountsPanel", () => ({
	default: () => <div data-testid="bank-accounts-panel">پنل حساب‌های بانکی</div>,
}));

vi.mock("../../sections/documents/ui/CompanyDocumentsPanel", () => ({
	default: () => <div data-testid="documents-panel">پنل مدارک شرکت</div>,
}));

vi.mock("../../sections/sms-gateway/ui/SmsGatewayMappingPanel", () => ({
	default: (props: any) => (
		<div data-testid="sms-gateway-panel" data-service-id={props.initialServiceId}>
			پنل مپینگ SMS Gateway
		</div>
	),
}));

function AccordionTestHarness({
	formValues,
	revision = 0,
}: {
	formValues?: Partial<CompanyProfileFormValues>
	revision?: number
}) {
	const methods = useForm<CompanyProfileFormValues>({
		defaultValues: {
			companyId: 10,
			serviceId: 1,
			companyType: "CP",
			colocationMode: "PARTNER",
			companyProfile: null,
			...formValues,
		},
	});

	return (
		<FormProvider {...methods}>
			<CompanyProfileAccordion revision={revision} />
		</FormProvider>
	);
}

describe("companyProfileAccordion", () => {
	let queryClient: QueryClient;

	beforeEach(() => {
		queryClient = new QueryClient({
			defaultOptions: { queries: { retry: false, staleTime: Infinity } },
		});
		vi.clearAllMocks();
		mockAccessState.canViewCompanyProfile = true;
		mockAccessState.allowedCards = [
			"company_public_profiles",
			"company_legal_profiles",
			"company_finance_profiles",
			"company_internal_profiles",
			"company_people",
			"company_shareholders",
			"company_bank_accounts",
			"company_documents",
		];

		queryClient.setQueryData(["common", "services"], {
			results: [
				{ id: 1, name: "Traffic Service", code: "traffic" },
				{ id: 2, name: "Telecom Frame", code: "telecom_frame" },
				{ id: 3, name: "SMS Service", code: "sms" },
				{ id: 4, name: "SMS Commission", code: "sms-commission" },
			],
		});
	});

	function renderAccordion(formValues?: Partial<CompanyProfileFormValues>, revision = 0) {
		return render(
			<ConfigProvider>
				<QueryClientProvider client={queryClient}>
					<AccordionTestHarness formValues={formValues} revision={revision} />
				</QueryClientProvider>
			</ConfigProvider>,
		);
	}

	it("renders Empty message when user lacks company_profile view permission", () => {
		mockAccessState.canViewCompanyProfile = false;
		renderAccordion();

		expect(
			screen.getByText("شما دسترسی مشاهده اطلاعات این شرکت را ندارید."),
		).toBeInTheDocument();
		expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
	});

	it("renders Empty message when user has profile view access but no cards are allowed", () => {
		mockAccessState.allowedCards = [];
		renderAccordion();

		expect(
			screen.getByText("بخشی برای نمایش به این کاربر فعال نیست."),
		).toBeInTheDocument();
		expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
	});

	it("renders all authorized standard tabs for traffic service", () => {
		renderAccordion({ serviceId: 1 });

		expect(screen.getByRole("tab", { name: "پروفایل شرکت" })).toBeInTheDocument();
		expect(screen.getByRole("tab", { name: "اشخاص کلیدی" })).toBeInTheDocument();
		expect(screen.getByRole("tab", { name: "سهام‌داران کلیدی" })).toBeInTheDocument();
		expect(screen.getByRole("tab", { name: "حساب‌های بانکی" })).toBeInTheDocument();
		expect(screen.getByRole("tab", { name: "مدارک شرکت" })).toBeInTheDocument();

		// Traffic service should NOT show SMS Gateway mapping tab
		expect(screen.queryByRole("tab", { name: "مپینگ SMS Gateway" })).not.toBeInTheDocument();
	});

	it("shows only company-info tab when only company info sub-cards are permitted", () => {
		mockAccessState.allowedCards = ["company_public_profiles"];
		renderAccordion({ serviceId: 1 });

		expect(screen.getByRole("tab", { name: "پروفایل شرکت" })).toBeInTheDocument();
		expect(screen.queryByRole("tab", { name: "اشخاص کلیدی" })).not.toBeInTheDocument();
		expect(screen.queryByRole("tab", { name: "سهام‌داران کلیدی" })).not.toBeInTheDocument();
		expect(screen.queryByRole("tab", { name: "حساب‌های بانکی" })).not.toBeInTheDocument();
		expect(screen.queryByRole("tab", { name: "مدارک شرکت" })).not.toBeInTheDocument();
	});

	it("renders SMS Gateway mapping tab conditionally when service code is sms", () => {
		renderAccordion({ serviceId: 3 });

		expect(screen.getByRole("tab", { name: "مپینگ SMS Gateway" })).toBeInTheDocument();
	});

	it("renders SMS Gateway mapping tab conditionally when service code is sms-commission", () => {
		renderAccordion({ serviceId: 4 });

		expect(screen.getByRole("tab", { name: "مپینگ SMS Gateway" })).toBeInTheDocument();
	});

	it("does not render SMS Gateway mapping tab for telecom_frame service", () => {
		renderAccordion({ serviceId: 2 });

		expect(screen.queryByRole("tab", { name: "مپینگ SMS Gateway" })).not.toBeInTheDocument();
	});

	it("switches active tab and triggers resetTabScroll", () => {
		renderAccordion({ serviceId: 1 });

		const peopleTab = screen.getByRole("tab", { name: "اشخاص کلیدی" });
		fireEvent.click(peopleTab);

		expect(mockResetTabScroll).toHaveBeenCalled();
	});

	it("passes individual permission flags to CompanyProfileAccordionPanel", () => {
		mockAccessState.allowedCards = ["company_public_profiles", "company_legal_profiles"];
		renderAccordion({ serviceId: 1 });

		const panel = screen.getByTestId("company-info-panel");
		expect(panel).toBeInTheDocument();

		const props = JSON.parse(panel.getAttribute("data-props") || "{}");
		expect(props.canSeePublic).toBe(true);
		expect(props.canSeeLegal).toBe(true);
		expect(props.canSeeFinance).toBe(false);
		expect(props.canSeeInternal).toBe(false);
		expect(props.companyId).toBe(10);
	});
});
