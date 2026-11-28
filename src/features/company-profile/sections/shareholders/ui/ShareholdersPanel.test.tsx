import type { CompanyProfileFormValues } from "#src/features/company-profile/model/company-profile.form.types.js";
import { render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import ShareholdersPanel from "./ShareholdersPanel";
import "#src/locales";

vi.mock("./ShareholdersTable", () => ({
	default: ({ serviceId, companyId }: { serviceId: number, companyId: number }) => (
		<div data-testid="shareholders-table" data-service={serviceId} data-company={companyId}>
			جدول سهامداران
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
			<ShareholdersPanel />
		</FormProvider>
	);
}

describe("shareholdersPanel", () => {
	it("renders prompt message when serviceId or companyId is not selected", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={null} companyId={null} />
			</ConfigProvider>,
		);

		expect(screen.getByText("ابتدا سرویس و سپس شرکت را انتخاب کنید.")).toBeInTheDocument();
		expect(screen.queryByTestId("shareholders-table")).not.toBeInTheDocument();
	});

	it("renders prompt message when only serviceId is selected but companyId is missing", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={1} companyId={null} />
			</ConfigProvider>,
		);

		expect(screen.getByText("ابتدا سرویس و سپس شرکت را انتخاب کنید.")).toBeInTheDocument();
		expect(screen.queryByTestId("shareholders-table")).not.toBeInTheDocument();
	});

	it("renders ShareholdersTable when both serviceId and companyId are provided", () => {
		render(
			<ConfigProvider>
				<PanelTestHarness serviceId={2} companyId={15} />
			</ConfigProvider>,
		);

		const table = screen.getByTestId("shareholders-table");
		expect(table).toBeInTheDocument();
		expect(table).toHaveAttribute("data-service", "2");
		expect(table).toHaveAttribute("data-company", "15");
	});
});
