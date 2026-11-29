import type { CompanyProfileFormValues } from "../../../model/company-profile.form.types";
import { render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import CompanyDocumentsPanel from "./CompanyDocumentsPanel";
import "#src/locales";

vi.mock("./CompanyDocumentsTable", () => ({
	default: ({ serviceId, companyId }: { serviceId: number, companyId: number }) => (
		<div data-testid="company-documents-table" data-service={serviceId} data-company={companyId}>
			جدول مدارک شرکت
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
			<CompanyDocumentsPanel />
		</FormProvider>
	);
}

describe("companyDocumentsPanel", () => {
	it("renders prompt message when serviceId and companyId are missing", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={null} companyId={null} />
			</ConfigProvider>,
		);

		expect(screen.getByText("ابتدا سرویس و سپس شرکت را انتخاب کنید.")).toBeInTheDocument();
		expect(screen.queryByTestId("company-documents-table")).not.toBeInTheDocument();
	});

	it("renders prompt message when serviceId is set but companyId is missing", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={1} companyId={null} />
			</ConfigProvider>,
		);

		expect(screen.getByText("ابتدا سرویس و سپس شرکت را انتخاب کنید.")).toBeInTheDocument();
		expect(screen.queryByTestId("company-documents-table")).not.toBeInTheDocument();
	});

	it("renders CompanyDocumentsTable when both serviceId and companyId are provided", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={4} companyId={22} />
			</ConfigProvider>,
		);

		const table = screen.getByTestId("company-documents-table");
		expect(table).toBeInTheDocument();
		expect(table).toHaveAttribute("data-service", "4");
		expect(table).toHaveAttribute("data-company", "22");
	});
});
