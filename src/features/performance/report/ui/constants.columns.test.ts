import type { GetPerformanceReportColumnsArgs } from "./constants";
import { describe, expect, it, vi } from "vitest";
import {
	filterAggregationKeys,
	formatReportDatacenterName,
	formatReportUserRef,
	formatSalesAgencyCostItems,
	getAllowedAggregationKeys,
	getPerformanceReportColumns,
	getReportDisplayMonth,
	getReportMonthLabel,
	getReportServiceLayout,
	getReportYearValue,
	getSalesAgencyTotalCost,
	getTrafficReportLayout,
	hasOperatorLanguageAggregationOptions,
	supportsOperatorLanguageAggregation,
} from "./constants";

const mockT = ((key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key) as never;

describe("constants.tsx helpers", () => {
	describe("getReportDisplayMonth", () => {
		it("returns month unchanged for Shamsi periodType", () => {
			expect(getReportDisplayMonth(1, "sh")).toBe(1);
			expect(getReportDisplayMonth(6, "sh")).toBe(6);
			expect(getReportDisplayMonth(12, "sh")).toBe(12);
		});

		it("shifts month by 3 months for fiscal calendar (month 4 becomes month 1)", () => {
			expect(getReportDisplayMonth(4, "fiscal")).toBe(1); // تیر -> دی
			expect(getReportDisplayMonth(5, "fiscal")).toBe(2); // مرداد -> بهمن
			expect(getReportDisplayMonth(1, "fiscal")).toBe(10); // فروردین -> مهر
			expect(getReportDisplayMonth(3, "fiscal")).toBe(12); // خرداد -> آذر
		});
	});

	describe("getReportYearValue & getReportMonthLabel", () => {
		const row = {
			sh_year: 1404,
			sh_month: 6,
			fiscal_year: 1403,
			fiscal_month: 3,
		} as never;

		it("returns correct year for shamsi and fiscal", () => {
			expect(getReportYearValue(row, "sh")).toBe(1404);
			expect(getReportYearValue(row, "fiscal")).toBe(1403);
			expect(getReportYearValue({} as never, "sh")).toBe("-");
			expect(getReportYearValue({} as never, "fiscal")).toBe("-");
		});

		it("returns correct month label for shamsi and fiscal", () => {
			expect(getReportMonthLabel(row, "sh")).toBe("شهریور");
			expect(getReportMonthLabel(row, "fiscal")).toBe("اسفند");
			expect(getReportMonthLabel({} as never, "sh")).toBe("-");
		});
	});

	describe("service layout and aggregation supports", () => {
		it("identifies operator/language aggregation support", () => {
			expect(supportsOperatorLanguageAggregation("sms")).toBe(true);
			expect(supportsOperatorLanguageAggregation("sms-commission")).toBe(true);
			expect(supportsOperatorLanguageAggregation("sms_commission")).toBe(true);
			expect(supportsOperatorLanguageAggregation("traffic")).toBe(false);

			expect(hasOperatorLanguageAggregationOptions("sms")).toBe(true);
			expect(hasOperatorLanguageAggregationOptions(null)).toBe(false);
		});

		it("filters aggregation keys according to allowed list", () => {
			const allowed = getAllowedAggregationKeys("openapi");
			expect(allowed).toEqual(["by_company", "by_month"]);
			expect(filterAggregationKeys(["by_company", "by_operator", "by_month"], allowed)).toEqual([
				"by_company",
				"by_month",
			]);
		});

		it("determines service layouts", () => {
			expect(getReportServiceLayout("openapi")).toBe("openapi");
			expect(getReportServiceLayout("sms")).toBe("sms");
			expect(getReportServiceLayout("sms_commission")).toBe("sms-commission");
			expect(getReportServiceLayout("psp")).toBe("psp");
			expect(getReportServiceLayout("shahkar")).toBe("shahkar");
			expect(getReportServiceLayout("traffic")).toBe("traffic");
			expect(getReportServiceLayout("sales_agency")).toBe("sales-agency");
			expect(getReportServiceLayout("custom")).toBe("default");
		});

		it("determines traffic layouts", () => {
			expect(getTrafficReportLayout(["COLLOCATION"])).toBe("collocation");
			expect(getTrafficReportLayout(["CP"])).toBe("cp");
			expect(getTrafficReportLayout(["CP", "COLLOCATION"])).toBe("mixed-collocation");
		});
	});

	describe("formatReportUserRef & formatReportDatacenterName", () => {
		it("formats user references", () => {
			expect(formatReportUserRef(null)).toBe("-");
			expect(formatReportUserRef("admin")).toBe("admin");
			expect(formatReportUserRef({ first_name: "Ali", last_name: "Rezaei" })).toBe("Ali Rezaei");
			expect(formatReportUserRef({ username: "user1" })).toBe("user1");
		});

		it("formats datacenter name", () => {
			expect(formatReportDatacenterName(null)).toBe("-");
			expect(formatReportDatacenterName("DC-1")).toBe("DC-1");
			expect(formatReportDatacenterName({ name: "Datacenter Central" })).toBe("Datacenter Central");
		});
	});

	describe("sales agency cost calculations", () => {
		it("calculates total cost from cost items", () => {
			const row = {
				cost_items: [
					{ cost_title: "هزینه مستقیم", amount: 100 },
					{ cost_title: "هزینه غیرمستقیم", amount: 250 },
				],
			} as never;

			expect(getSalesAgencyTotalCost(row)).toBe(350);
			expect(getSalesAgencyTotalCost({} as never)).toBeNull();
		});

		it("formats cost items with or without rial", () => {
			const row = {
				cost_items: [
					{ cost_title: "نماینده", amount: 1000 },
				],
			} as never;

			const resultRial = formatSalesAgencyCostItems(row, true);
			expect(resultRial).toContain("۱٬۰۰۰");

			const resultToman = formatSalesAgencyCostItems(row, false);
			expect(resultToman).toContain("۱۰۰");
		});
	});

	describe("getPerformanceReportColumns", () => {
		const baseArgs: GetPerformanceReportColumnsArgs = {
			t: mockT,
			selectedServiceCode: "traffic",
			selectedServiceName: "ترافیک",
			serviceOptions: [{ label: "ترافیک", value: 1, code: "traffic" }],
			companyTypeOptions: [{ label: "CP", value: "CP" }],
			contractTypeOptions: [],
			smsReportTypeOptions: [],
			selectedFinancialColumns: ["income", "expense", "profit", "contractType", "showBaseUnit"],
			selectedAuditColumns: ["createdByUser", "updatedByUser"],
			defaultConversionRatio: null,
			isDefaultConversionRatioInvalid: false,
			isAuditColumnsDisabled: false,
			selectedAggregation: [],
			selectedSmsReportType: "normal",
			selectedPeriodType: "sh",
			selectedCompanyType: ["CP"],
			isSmsService: false,
			isTrafficService: true,
			supportsOperatorLanguageAggregation: false,
			requiresCompanyType: true,
			onServiceChange: vi.fn(),
			onCompanyTypeChange: vi.fn(),
			onContractTypeChange: vi.fn(),
			onSmsReportTypeChange: vi.fn(),
			operatorGovernmentFilters: { mode: "operators", smsCommission: "both", operators: [], languages: [] },
			canFilterSmsCommission: false,
			onOperatorGovernmentFiltersChange: vi.fn(),
			onDefaultConversionRatioChange: vi.fn(),
			renderRowActions: vi.fn(() => "actions"),
		};

		it("generates columns for traffic layout including base units and audits", () => {
			const columns = getPerformanceReportColumns(baseArgs);
			expect(columns.length).toBeGreaterThan(5);

			const titles = columns.map(col => typeof col.title === "string" ? col.title : "");
			expect(titles).toContain("common.action");
		});

		it("uses telecom/karashab titles for PREMIUM-only and drops volume columns when PREMIUM is mixed with other types", () => {
			const volumeKeys = ["value", "value_receive"];
			const dataIndexes = (companyType: string[]) => getPerformanceReportColumns({ ...baseArgs, selectedCompanyType: companyType }).map(col => col.dataIndex);

			expect(dataIndexes(["CP"])).toEqual(expect.arrayContaining(volumeKeys));
			expect(dataIndexes(["PREMIUM"])).toEqual(expect.arrayContaining(volumeKeys));
			expect(dataIndexes(["CP", "PREMIUM"])).not.toEqual(expect.arrayContaining(["value"]));
			expect(dataIndexes(["CP", "PREMIUM"])).not.toEqual(expect.arrayContaining(["value_receive"]));

			const premiumTitles = getPerformanceReportColumns({ ...baseArgs, selectedCompanyType: ["PREMIUM"] }).map(col => col.title);
			expect(premiumTitles).toContain("performance.fields.traffic.telecomTraffic");
			expect(premiumTitles).not.toContain("performance.fields.traffic.sentTraffic");
		});

		it("generates columns for SMS service with operator and language", () => {
			const smsArgs: GetPerformanceReportColumnsArgs = {
				...baseArgs,
				selectedServiceCode: "sms",
				selectedServiceName: "پیامک",
				isSmsService: true,
				isTrafficService: false,
				supportsOperatorLanguageAggregation: true,
				requiresCompanyType: false,
			};

			const columns = getPerformanceReportColumns(smsArgs);
			expect(columns.length).toBeGreaterThan(0);
		});

		it("generates columns for OpenAPI service", () => {
			const openapiArgs: GetPerformanceReportColumnsArgs = {
				...baseArgs,
				selectedServiceCode: "openapi",
				selectedServiceName: "OpenAPI",
				isSmsService: false,
				isTrafficService: false,
				supportsOperatorLanguageAggregation: false,
				requiresCompanyType: false,
			};

			const columns = getPerformanceReportColumns(openapiArgs);
			expect(columns.length).toBeGreaterThan(0);
		});
	});
});
