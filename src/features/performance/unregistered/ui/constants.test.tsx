import type { GetPerformanceColumnsArgs } from "./constants";
import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPerformanceColumns } from "./constants";

describe("unregistered getPerformanceColumns", () => {
	const mockT = ((key: string) => key) as any;
	let defaultArgs: GetPerformanceColumnsArgs;

	beforeEach(() => {
		defaultArgs = {
			t: mockT,
			selectedServiceCodes: ["sms"],
			permittedCompanyTypeOptions: [
				{ key: "CP", value: "محتوا دهنده" },
				{ key: "AGGREGATOR", value: "تجمیع کننده" },
				{ key: "COLLOCATION", value: "هم مکانی" },
			],
			setSelectedServices: vi.fn(),
			setSelectedCompanyTypes: vi.fn(),
			serviceOptions: [
				{ label: "پیامک", value: 1, code: "sms" },
				{ label: "ترافیک", value: 2, code: "traffic" },
				{ label: "پی‌اس‌پی", value: 3, code: "psp" },
				{ label: "اوپن‌ای‌پی‌آی", value: 4, code: "openapi" },
			],
			companyOptions: [
				{ label: "شرکت اول", value: 10 },
				{ label: "شرکت دوم", value: 20 },
			],
			isCompanyDisabled: false,
			companyPlaceholder: "انتخاب شرکت",
			showCollocationMode: false,
		};
	});

	it("returns standard columns configuration structure", () => {
		const columns = getPerformanceColumns(defaultArgs);
		const dataIndexes = columns.map(c => c.dataIndex);

		expect(dataIndexes).toContain("index");
		expect(dataIndexes).toContain("service_name");
		expect(dataIndexes).toContain("service_ids");
		expect(dataIndexes).toContain("company_name");
		expect(dataIndexes).toContain("company_ids");
		expect(dataIndexes).toContain("company_type");
		expect(dataIndexes).toContain("is_official");
		expect(dataIndexes).toContain("collocation_mode");
		expect(dataIndexes).toContain("sh_year");
		expect(dataIndexes).toContain("sh_month");
	});

	describe("visibility flags based on selected services and showCollocationMode", () => {
		it("shows company_type column, company_type filter and contract_type when service is 'sms' or 'traffic'", () => {
			const columns = getPerformanceColumns({
				...defaultArgs,
				selectedServiceCodes: ["sms"],
			});

			const companyTypeCol = columns.find(c => c.dataIndex === "company_type" && !c.key);
			const companyTypeFilter = columns.find(c => c.key === "company_type_filter");
			const contractTypeCol = columns.find(c => c.dataIndex === "is_official");

			expect(companyTypeCol?.hideInTable).toBe(false);
			expect(companyTypeFilter?.hideInSearch).toBe(false);
			expect(contractTypeCol?.hideInTable).toBe(false);
		});

		it("shows company_type column for 'psp' but hides company_type filter and contract_type", () => {
			const columns = getPerformanceColumns({
				...defaultArgs,
				selectedServiceCodes: ["psp"],
			});

			const companyTypeCol = columns.find(c => c.dataIndex === "company_type" && !c.key);
			const companyTypeFilter = columns.find(c => c.key === "company_type_filter");
			const contractTypeCol = columns.find(c => c.dataIndex === "is_official");

			expect(companyTypeCol?.hideInTable).toBe(false);
			expect(companyTypeFilter?.hideInSearch).toBe(true);
			expect(contractTypeCol?.hideInTable).toBe(true);
		});

		it("hides company_type column, filter and contract_type for other services like 'openapi'", () => {
			const columns = getPerformanceColumns({
				...defaultArgs,
				selectedServiceCodes: ["openapi"],
			});

			const companyTypeCol = columns.find(c => c.dataIndex === "company_type" && !c.key);
			const companyTypeFilter = columns.find(c => c.key === "company_type_filter");
			const contractTypeCol = columns.find(c => c.dataIndex === "is_official");

			expect(companyTypeCol?.hideInTable).toBe(true);
			expect(companyTypeFilter?.hideInSearch).toBe(true);
			expect(contractTypeCol?.hideInTable).toBe(true);
		});

		it("toggles collocation_mode column visibility with showCollocationMode", () => {
			const colsHidden = getPerformanceColumns({ ...defaultArgs, showCollocationMode: false });
			const colsShown = getPerformanceColumns({ ...defaultArgs, showCollocationMode: true });

			const colHidden = colsHidden.find(c => c.dataIndex === "collocation_mode");
			const colShown = colsShown.find(c => c.dataIndex === "collocation_mode");

			expect(colHidden?.hideInTable).toBe(true);
			expect(colShown?.hideInTable).toBe(false);
		});
	});

	describe("filter fieldProps and onChange handlers", () => {
		it("handles service_ids onChange by normalizing numeric values", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const serviceIdsCol = columns.find(c => c.dataIndex === "service_ids");
			const onChange = (serviceIdsCol?.fieldProps as any)?.onChange;

			onChange(["1", 2, "invalid", 0, -3]);
			expect(defaultArgs.setSelectedServices).toHaveBeenCalledWith([1, 2]);

			onChange(null);
			expect(defaultArgs.setSelectedServices).toHaveBeenCalledWith([]);
		});

		it("sets company_ids placeholder and disabled state properly", () => {
			const columns = getPerformanceColumns({
				...defaultArgs,
				isCompanyDisabled: true,
				companyPlaceholder: "لطفاً ابتدا سرویس را انتخاب کنید",
			});
			const companyIdsCol = columns.find(c => c.dataIndex === "company_ids");

			expect((companyIdsCol?.fieldProps as any)?.disabled).toBe(true);
			expect((companyIdsCol?.fieldProps as any)?.placeholder).toBe("لطفاً ابتدا سرویس را انتخاب کنید");
		});

		it("places company_type_filter before company_ids and configures it as multi-select", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const companyTypeFilterIndex = columns.findIndex(c => c.key === "company_type_filter");
			const companyIdsIndex = columns.findIndex(c => c.dataIndex === "company_ids");
			const companyTypeFilter = columns[companyTypeFilterIndex];
			const onChange = (companyTypeFilter?.fieldProps as any)?.onChange;

			expect(companyTypeFilterIndex).toBeGreaterThan(-1);
			expect(companyIdsIndex).toBeGreaterThan(-1);
			expect(companyTypeFilterIndex).toBeLessThan(companyIdsIndex);
			expect((companyTypeFilter?.fieldProps as any)?.mode).toBe("multiple");

			onChange(["CP", "AGGREGATOR", ""]);
			expect(defaultArgs.setSelectedCompanyTypes).toHaveBeenCalledWith(["CP", "AGGREGATOR"]);

			onChange(null);
			expect(defaultArgs.setSelectedCompanyTypes).toHaveBeenCalledWith([]);
		});

		it("configures sh_years and sh_months as multi-select filters with numeric options", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const shYearsCol = columns.find(c => c.dataIndex === "sh_years");
			const shMonthsCol = columns.find(c => c.dataIndex === "sh_months");

			expect(shYearsCol?.hideInTable).toBe(true);
			expect((shYearsCol?.fieldProps as any)?.mode).toBe("multiple");
			expect((shYearsCol?.fieldProps as any)?.options?.length).toBeGreaterThan(0);

			expect(shMonthsCol?.hideInTable).toBe(true);
			expect((shMonthsCol?.fieldProps as any)?.mode).toBe("multiple");
			expect((shMonthsCol?.fieldProps as any)?.options?.map((o: any) => o.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
		});
	});

	describe("column renderers", () => {
		it("renders service name using record name or fallback lookup", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const serviceCol = columns.find(c => c.dataIndex === "service_name");
			const renderFn = serviceCol?.render as any;

			expect(renderFn(null, { service_name: "سرویس پیامک" })).toBe("سرویس پیامک");
			expect(renderFn(null, { service: 1 })).toBe("پیامک");
			expect(renderFn(null, { service: 999 })).toBe("-");
		});

		it("renders company name using record name or fallback lookup", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const companyCol = columns.find(c => c.dataIndex === "company_name");
			const renderFn = companyCol?.render as any;

			expect(renderFn(null, { company_name: "همراه اول" })).toBe("همراه اول");
			expect(renderFn(null, { company: 10 })).toBe("شرکت اول");
			expect(renderFn(null, { company: 999 })).toBe("-");
		});

		it("renders company type correctly for supported services and '-' for others", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const companyTypeCol = columns.find(c => c.dataIndex === "company_type" && !c.key);
			const renderFn = companyTypeCol?.render as any;

			// Service is SMS (supported) with mapped label
			expect(renderFn(null, { service_code: "sms", company_type: "CP" })).toBe("محتوا دهنده");
			// Service is traffic (supported) with raw key fallback when unmapped
			expect(renderFn(null, { service_code: "traffic", company_type: "NEW_TYPE" })).toBe("NEW_TYPE");
			// Object representation
			expect(renderFn(null, { service_code: "sms", company_type: { name: "محتوا دهنده" } })).toBe("محتوا دهنده");
			// Non-supported service
			expect(renderFn(null, { service_code: "openapi", company_type: "CP" })).toBe("-");
			// Null company type
			expect(renderFn(null, { service_code: "sms", company_type: null })).toBe("-");
		});

		it("renders is_official tag for true/false and '-' for non-boolean", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const contractTypeCol = columns.find(c => c.dataIndex === "is_official");
			const renderFn = contractTypeCol?.render as any;

			const officialElement = renderFn(null, { is_official: true });
			const { container: container1 } = render(officialElement);
			expect(container1.textContent).toBe("performance.contractType.official");

			const unofficialElement = renderFn(null, { is_official: false });
			const { container: container2 } = render(unofficialElement);
			expect(container2.textContent).toBe("performance.contractType.unofficial");

			expect(renderFn(null, { is_official: null })).toBe("-");
		});

		it("renders collocation_mode tag when company_type is COLLOCATION and mode is present", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const collocationCol = columns.find(c => c.dataIndex === "collocation_mode");
			const renderFn = collocationCol?.render as any;

			const tagElement = renderFn(null, { company_type: "COLLOCATION", collocation_mode: "hybrid" });
			const { container } = render(tagElement);
			expect(container.textContent).toBe("HYBRID");

			expect(renderFn(null, { company_type: "CP", collocation_mode: "hybrid" })).toBe("-");
			expect(renderFn(null, { company_type: "COLLOCATION", collocation_mode: null })).toBe("-");
		});

		it("renders sh_year and sh_month with Persian month names", () => {
			const columns = getPerformanceColumns(defaultArgs);
			const yearCol = columns.find(c => c.dataIndex === "sh_year");
			const monthCol = columns.find(c => c.dataIndex === "sh_month");

			const yearRender = yearCol?.render as any;
			const monthRender = monthCol?.render as any;

			expect(yearRender(null, { sh_year: 1404 })).toBe(1404);
			expect(yearRender(null, {})).toBe("-");

			// Month 1 should resolve to "فروردین" from MONTH_OPTIONS
			expect(monthRender(null, { sh_month: 1 })).toBe("فروردین");
			expect(monthRender(null, { sh_month: 12 })).toBe("اسفند");
			// Unlisted numeric/string
			expect(monthRender(null, { sh_month: 99 })).toBe(99);
			expect(monthRender(null, {})).toBe("-");
		});
	});
});
