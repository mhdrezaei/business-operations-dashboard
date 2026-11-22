import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReportSummaryCards } from "./ReportSummaryCards";

describe("reportSummaryCards", () => {
	it("renders nothing when items list is empty", () => {
		const { container } = render(<ReportSummaryCards items={[]} />);
		expect(container.firstChild).toBeNull();
	});

	it("renders cards with labels and values", () => {
		const items = [
			{ key: "income", label: "درآمد کل", value: "۱٬۰۰۰٬۰۰۰ ریال" },
			{ key: "expense", label: "هزینه کل", value: "۴۰۰٬۰۰۰ ریال" },
			{ key: "profit", label: "سود خالص", value: "۶۰۰٬۰۰۰ ریال" },
		];

		render(<ReportSummaryCards items={items} />);

		expect(screen.getByRole("list")).toBeInTheDocument();
		expect(screen.getAllByRole("listitem")).toHaveLength(3);

		expect(screen.getByText("درآمد کل")).toBeInTheDocument();
		expect(screen.getByText("۱٬۰۰۰٬۰۰۰ ریال")).toBeInTheDocument();
		expect(screen.getByText("هزینه کل")).toBeInTheDocument();
		expect(screen.getByText("۴۰۰٬۰۰۰ ریال")).toBeInTheDocument();
		expect(screen.getByText("سود خالص")).toBeInTheDocument();
		expect(screen.getByText("۶۰۰٬۰۰۰ ریال")).toBeInTheDocument();
	});
});
