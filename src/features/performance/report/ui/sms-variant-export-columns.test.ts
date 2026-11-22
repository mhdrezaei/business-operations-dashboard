import type { FinanceRowTypeLabels } from "../model/sms-report-variants";
import type { ReportExportColumn } from "./export";
import { describe, expect, it } from "vitest";
import { addSmsVariantExportColumns } from "./sms-variant-export-columns";

describe("addSmsVariantExportColumns", () => {
	const baseColumns: ReportExportColumn[] = [
		{ title: "شرکت", getValue: row => String(row.company_name ?? "") },
		{ title: "تعداد", getValue: row => String(row.value ?? "") },
		{ title: "مبلغ", getValue: row => String(row.income_financial ?? "") },
	];

	const rowTypeLabels: FinanceRowTypeLabels = {
		government: "سهم دولت",
		profit: "سود کاراشاب",
		overall: "مجموع",
	};

	const args = {
		variant: "normal" as const,
		countTitle: "تعداد",
		serviceNameTitle: "سرویس",
		serviceNameFallback: "پیامک",
		rowTypeTitle: "نوع ردیف",
		rowTypeLabels,
		getOperatorLabel: (op: unknown) => String(op ?? ""),
		getLanguageLabel: (lang: unknown) => String(lang ?? ""),
	};

	it("returns columns unchanged for normal SMS report", () => {
		const result = addSmsVariantExportColumns(baseColumns, { ...args, variant: "normal" });
		expect(result).toEqual(baseColumns);
	});

	it("inserts rowType column before countTitle for finance variant", () => {
		const result = addSmsVariantExportColumns(baseColumns, { ...args, variant: "finance" });
		expect(result).toHaveLength(4);
		expect(result[0].title).toBe("شرکت");
		expect(result[1].title).toBe("نوع ردیف");
		expect(result[2].title).toBe("تعداد");
		expect(result[3].title).toBe("مبلغ");

		// Test row value formatting
		const mockRow = {
			row_type: "government",
		} as never;
		expect(result[1].getValue(mockRow)).toBe("سهم دولت");
	});

	it("appends rowType column at the end if countTitle is not found for finance variant", () => {
		const colsWithoutCount: ReportExportColumn[] = [
			{ title: "شرکت", getValue: row => String(row.company_name ?? "") },
		];
		const result = addSmsVariantExportColumns(colsWithoutCount, { ...args, variant: "finance" });
		expect(result).toHaveLength(2);
		expect(result[1].title).toBe("نوع ردیف");
	});

	it("prepends serviceName column for summary variant", () => {
		const result = addSmsVariantExportColumns(baseColumns, { ...args, variant: "summary" });
		expect(result).toHaveLength(4);
		expect(result[0].title).toBe("سرویس");
		expect(result[1].title).toBe("شرکت");

		expect(result[0].getValue({ service_name: "سرویس پیامک ۲" } as never)).toBe("سرویس پیامک ۲");
		expect(result[0].getValue({ service_name: "" } as never)).toBe("پیامک");
		expect(result[0].getValue({} as never)).toBe("پیامک");
	});

	it("prepends serviceName column for operatorGovernment variant", () => {
		const result = addSmsVariantExportColumns(baseColumns, { ...args, variant: "operatorGovernment" });
		expect(result).toHaveLength(4);
		expect(result[0].title).toBe("سرویس");
		expect(result[1].title).toBe("شرکت");
	});
});
