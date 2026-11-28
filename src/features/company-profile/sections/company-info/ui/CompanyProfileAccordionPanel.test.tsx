import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import CompanyProfileAccordionPanel from "./CompanyProfileAccordionPanel";

vi.mock("./public/PublicProfilePanel", () => ({
	default: ({ companyId }: any) => <div data-testid="public-panel" data-company-id={companyId}>پنل عمومی</div>,
}));

vi.mock("./legal/LegalProfilePanel", () => ({
	default: ({ companyId }: any) => <div data-testid="legal-panel" data-company-id={companyId}>پنل حقوقی</div>,
}));

vi.mock("./finance/FinanceProfilePanel", () => ({
	default: ({ companyId }: any) => <div data-testid="finance-panel" data-company-id={companyId}>پنل مالی</div>,
}));

vi.mock("./internal/InternalProfilePanel", () => ({
	default: ({ companyId }: any) => <div data-testid="internal-panel" data-company-id={companyId}>پنل داخلی</div>,
}));

describe("companyProfileAccordionPanel", () => {
	const defaultProps = {
		companyId: 42,
		canSeePublic: true,
		canSeeLegal: true,
		canSeeFinance: true,
		canSeeInternal: true,
	};

	it("renders empty message when no panels are permitted", () => {
		render(
			<CompanyProfileAccordionPanel
				companyId={42}
				canSeePublic={false}
				canSeeLegal={false}
				canSeeFinance={false}
				canSeeInternal={false}
			/>,
		);

		expect(screen.getByText("هیچ کارت اطلاعات شرکتی مجازی فعال نیست.")).toBeInTheDocument();
		expect(screen.queryByTestId("public-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("legal-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("finance-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("internal-panel")).not.toBeInTheDocument();
	});

	it("renders all four profile panels when all permissions are granted", () => {
		render(<CompanyProfileAccordionPanel {...defaultProps} />);

		const publicPanel = screen.getByTestId("public-panel");
		const legalPanel = screen.getByTestId("legal-panel");
		const financePanel = screen.getByTestId("finance-panel");
		const internalPanel = screen.getByTestId("internal-panel");

		expect(publicPanel).toBeInTheDocument();
		expect(legalPanel).toBeInTheDocument();
		expect(financePanel).toBeInTheDocument();
		expect(internalPanel).toBeInTheDocument();

		expect(publicPanel).toHaveAttribute("data-company-id", "42");
		expect(legalPanel).toHaveAttribute("data-company-id", "42");
		expect(financePanel).toHaveAttribute("data-company-id", "42");
		expect(internalPanel).toHaveAttribute("data-company-id", "42");
	});

	it("renders only Public panel when only canSeePublic is true", () => {
		render(
			<CompanyProfileAccordionPanel
				{...defaultProps}
				canSeePublic
				canSeeLegal={false}
				canSeeFinance={false}
				canSeeInternal={false}
			/>,
		);

		expect(screen.getByTestId("public-panel")).toBeInTheDocument();
		expect(screen.queryByTestId("legal-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("finance-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("internal-panel")).not.toBeInTheDocument();
	});

	it("renders only Legal panel when only canSeeLegal is true", () => {
		render(
			<CompanyProfileAccordionPanel
				{...defaultProps}
				canSeePublic={false}
				canSeeLegal
				canSeeFinance={false}
				canSeeInternal={false}
			/>,
		);

		expect(screen.queryByTestId("public-panel")).not.toBeInTheDocument();
		expect(screen.getByTestId("legal-panel")).toBeInTheDocument();
		expect(screen.queryByTestId("finance-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("internal-panel")).not.toBeInTheDocument();
	});

	it("renders only Finance panel when only canSeeFinance is true", () => {
		render(
			<CompanyProfileAccordionPanel
				{...defaultProps}
				canSeePublic={false}
				canSeeLegal={false}
				canSeeFinance
				canSeeInternal={false}
			/>,
		);

		expect(screen.queryByTestId("public-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("legal-panel")).not.toBeInTheDocument();
		expect(screen.getByTestId("finance-panel")).toBeInTheDocument();
		expect(screen.queryByTestId("internal-panel")).not.toBeInTheDocument();
	});

	it("renders only Internal panel when only canSeeInternal is true", () => {
		render(
			<CompanyProfileAccordionPanel
				{...defaultProps}
				canSeePublic={false}
				canSeeLegal={false}
				canSeeFinance={false}
				canSeeInternal
			/>,
		);

		expect(screen.queryByTestId("public-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("legal-panel")).not.toBeInTheDocument();
		expect(screen.queryByTestId("finance-panel")).not.toBeInTheDocument();
		expect(screen.getByTestId("internal-panel")).toBeInTheDocument();
	});
});
