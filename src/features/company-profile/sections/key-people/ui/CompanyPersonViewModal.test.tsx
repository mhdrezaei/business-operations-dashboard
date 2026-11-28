import type { CompanyPersonDto } from "../model/company-people.types";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import CompanyPersonViewModal from "./CompanyPersonViewModal";
import "#src/locales";

describe("companyPersonViewModal", () => {
	const mockPerson: CompanyPersonDto = {
		id: 1,
		company: 10,
		service: 1,
		role: "CEO",
		full_name: "رضا محمدی",
		is_signatory: true,
		national_id: "0012345678",
		title: "مدیر عامل ارشد",
		gender: "MALE",
		official_gazette_number: "12345/ت",
		official_gazette_date: "2024-03-20T00:00:00Z",
		role_slot_group: "signatories",
		role_slot_index: 1,
		contract_order: 1,
		phone: ["09121111111", "02188888888"],
		email: ["ceo@company.com"],
	};

	it("does not render modal content when person is null", () => {
		render(
			<ConfigProvider>
				<CompanyPersonViewModal person={null} onClose={vi.fn()} />
			</ConfigProvider>,
		);

		expect(screen.queryByText("مشاهده شخص کلیدی")).not.toBeInTheDocument();
	});

	it("renders all person details correctly when person is provided", () => {
		render(
			<ConfigProvider>
				<CompanyPersonViewModal person={mockPerson} onClose={vi.fn()} />
			</ConfigProvider>,
		);

		expect(screen.getByText("مشاهده شخص کلیدی")).toBeInTheDocument();
		expect(screen.getByText("رضا محمدی")).toBeInTheDocument();
		expect(screen.getByText("مدیرعامل")).toBeInTheDocument();
		expect(screen.getByText("بله")).toBeInTheDocument();
		expect(screen.getByText("0012345678")).toBeInTheDocument();
		expect(screen.getByText("مدیر عامل ارشد")).toBeInTheDocument();
		expect(screen.getByText("آقا")).toBeInTheDocument();
		expect(screen.getByText("12345/ت")).toBeInTheDocument();
		expect(screen.getByText("1")).toBeInTheDocument();
		expect(screen.getByText("گروه صاحبان امضا")).toBeInTheDocument();
		expect(screen.getByText("09121111111، 02188888888")).toBeInTheDocument();
		expect(screen.getByText("ceo@company.com")).toBeInTheDocument();
	});

	it("renders fallback placeholders when optional fields are empty or null", () => {
		const minimalPerson: CompanyPersonDto = {
			id: 2,
			company: 10,
			service: 1,
			role: "OTHER",
			full_name: "",
			is_signatory: false,
			national_id: null,
			title: null,
			gender: null,
			official_gazette_number: null,
			official_gazette_date: null,
			role_slot_group: null,
			role_slot_index: null,
			contract_order: null,
			phone: null,
			email: null,
		};

		render(
			<ConfigProvider>
				<CompanyPersonViewModal person={minimalPerson} onClose={vi.fn()} />
			</ConfigProvider>,
		);

		expect(screen.getByText("سایر")).toBeInTheDocument();
		expect(screen.getByText("خیر")).toBeInTheDocument();
		expect(screen.getByText("تعیین نشده")).toBeInTheDocument();
		expect(screen.getByText("نمایش داده نمی‌شود")).toBeInTheDocument();
		expect(screen.getByText("ثبت نشده")).toBeInTheDocument();
	});

	it("calls onClose when modal close button is clicked", () => {
		const handleClose = vi.fn();
		render(
			<ConfigProvider>
				<CompanyPersonViewModal person={mockPerson} onClose={handleClose} />
			</ConfigProvider>,
		);

		const closeBtn = screen.getByRole("button", { name: "Close" });
		fireEvent.click(closeBtn);

		expect(handleClose).toHaveBeenCalledTimes(1);
	});
});
