import type { CompanyProfileFormValues } from "#src/features/company-profile/model/company-profile.form.types.js";
import { render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import BankAccountsPanel from "./BankAccountsPanel";
import "#src/locales";

vi.mock("./BankAccountsTable", () => ({
	default: ({ serviceId, companyId }: { serviceId: number, companyId: number }) => (
		<div data-testid="bank-accounts-table" data-service={serviceId} data-company={companyId}>
			جدول حساب‌های بانکی
		</div>
	),
}));

function PanelTestHarness({ serviceId, companyId }: { serviceId?: number | null, companyId?: number | null }) {
	const methods = useForm<CompanyProfileFormValues>({
		defaultValues: {
			companyId: companyId as any,
			serviceId: serviceId as any,
			companyType: "CP",
			colocationMode: "PARTNER",
			companyProfile: null,
		},
	});

	return (
		<FormProvider {...methods}>
			<BankAccountsPanel />
		</FormProvider>
	);
}

describe("bankAccountsPanel", () => {
	it("renders prompt message when serviceId or companyId is missing", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={null} companyId={null} />
			</ConfigProvider>,
		);

		expect(screen.getByText("ابتدا سرویس و سپس شرکت را انتخاب کنید.")).toBeInTheDocument();
		expect(screen.queryByTestId("bank-accounts-table")).not.toBeInTheDocument();
	});

	it("renders prompt message when serviceId is present but companyId is missing", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={1} companyId={null} />
			</ConfigProvider>,
		);

		expect(screen.getByText("ابتدا سرویس و سپس شرکت را انتخاب کنید.")).toBeInTheDocument();
		expect(screen.queryByTestId("bank-accounts-table")).not.toBeInTheDocument();
	});

	it("renders BankAccountsTable when both serviceId and companyId are provided", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={3} companyId={25} />
			</ConfigProvider>,
		);

		const table = screen.getByTestId("bank-accounts-table");
		expect(table).toBeInTheDocument();
		expect(table).toHaveAttribute("data-service", "3");
		expect(table).toHaveAttribute("data-company", "25");
	});
});
