import type { ProColumns } from "@ant-design/pro-components";
import type { PerformanceReportRow } from "../../model/performance.report.types";
import { render, screen } from "@testing-library/react";
import { Table } from "antd";
import { describe, expect, it } from "vitest";
import { ReportTotalsSummary } from "./ReportTotalsSummary";

describe("reportTotalsSummary", () => {
	it("renders total row under the table with formatted cells", () => {
		const columns: ProColumns<PerformanceReportRow>[] = [
			{
				title: "ردیف",
				dataIndex: "index",
				valueType: "indexBorder",
			},
			{
				title: "شرکت",
				dataIndex: "company_name",
			},
			{
				title: "درآمد",
				dataIndex: "income_financial",
				render: (_, row) => `${row.income_financial ?? 0} ریال`,
			},
		];

		const rows: PerformanceReportRow[] = [
			{
				id: 999,
				service_id: 1,
				service_code: "traffic",
				company_id: 0,
				company_name: "",
				sh_year: 1404,
				sh_month: 5,
				operation_type: "",
				income_financial: 5000000,
			} as PerformanceReportRow,
		];

		render(
			<Table
				columns={columns as never}
				dataSource={[]}
				summary={() => <ReportTotalsSummary columns={columns} rows={rows} label="جمع کل" />}
			/>,
		);

		expect(screen.getByText("جمع کل")).toBeInTheDocument();
		expect(screen.getByText("5000000 ریال")).toBeInTheDocument();
	});

	it("renders unit label for per-unit total rows", () => {
		const columns: ProColumns<PerformanceReportRow>[] = [
			{
				title: "شرکت",
				dataIndex: "company_name",
			},
			{
				title: "مقدار",
				dataIndex: "value",
				render: (_, row) => `${row.value ?? 0}`,
			},
		];

		const rows: PerformanceReportRow[] = [
			{
				id: 1,
				service_id: 1,
				service_code: "traffic",
				company_id: 0,
				company_name: "",
				sh_year: 1404,
				sh_month: 5,
				operation_type: "",
				contract_unit: "GB/month",
				value: 200,
			} as PerformanceReportRow,
		];

		render(
			<Table
				columns={columns as never}
				dataSource={[]}
				summary={() => <ReportTotalsSummary columns={columns} rows={rows} label="جمع کل" />}
			/>,
		);

		expect(screen.getByText("جمع کل (GB/month)")).toBeInTheDocument();
		expect(screen.getByText("200")).toBeInTheDocument();
	});
});
