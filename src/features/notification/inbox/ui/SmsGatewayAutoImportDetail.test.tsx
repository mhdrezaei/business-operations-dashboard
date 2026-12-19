import type { NotificationItem } from "#src/api/notifications/types";
import { fireEvent, renderWithProviders, screen } from "#tests/test-utils";
import { describe, expect, it } from "vitest";
import { SmsGatewayAutoImportDetail } from "./SmsGatewayAutoImportDetail";

function makeSmsNotification(data: Record<string, unknown>): NotificationItem {
	return {
		id: 1,
		title: "گزارش",
		message: "",
		isRead: false,
		createdAt: "2026-12-19T10:00:00Z",
		type: null,
		avatar: null,
		raw: { data },
	};
}

describe("smsGatewayAutoImportDetail", () => {
	it("shows at most 4 unmapped tags initially and expands/collapses on button click", () => {
		const unmapped = ["شرکت ۱", "شرکت ۲", "شرکت ۳", "شرکت ۴", "شرکت ۵", "شرکت ۶", "شرکت ۷"];
		renderWithProviders(
			<SmsGatewayAutoImportDetail
				notification={makeSmsNotification({
					event_suffix: "sms_unmapped",
					sh_year: 1405,
					sh_month: 9,
					unmapped,
				})}
			/>,
		);

		for (const name of unmapped.slice(0, 4))
			expect(screen.getByRole("button", { name: new RegExp(name) })).toBeInTheDocument();
		for (const name of unmapped.slice(4))
			expect(screen.queryByRole("button", { name: new RegExp(name) })).not.toBeInTheDocument();

		const expandBtn = screen.getByRole("button", { name: /\+3/ });
		fireEvent.click(expandBtn);

		for (const name of unmapped)
			expect(screen.getByRole("button", { name: new RegExp(name) })).toBeInTheDocument();

		const collapseBtn = screen.getByRole("button", { name: /نمایش کمتر|Show less/i });
		fireEvent.click(collapseBtn);

		for (const name of unmapped.slice(4))
			expect(screen.queryByRole("button", { name: new RegExp(name) })).not.toBeInTheDocument();
	});

	it("does not render toggle button when there are 4 or fewer items", () => {
		const unmapped = ["شرکت ۱", "شرکت ۲", "شرکت ۳", "شرکت ۴"];
		renderWithProviders(
			<SmsGatewayAutoImportDetail
				notification={makeSmsNotification({
					event_suffix: "sms_unmapped",
					sh_year: 1405,
					sh_month: 9,
					unmapped,
				})}
			/>,
		);

		for (const name of unmapped)
			expect(screen.getByRole("button", { name: new RegExp(name) })).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /نمایش همه|Show all|\+/i })).not.toBeInTheDocument();
	});

	it("caps company section tags at 4 and expands on click", () => {
		const imported = Array.from({ length: 6 }, (_, i) => ({
			company_id: i + 1,
			company_name: `شرکت ثبت‌شده ${i + 1}`,
		}));

		renderWithProviders(
			<SmsGatewayAutoImportDetail
				notification={makeSmsNotification({
					event_suffix: "sms",
					sh_year: 1405,
					sh_month: 9,
					imported,
				})}
			/>,
		);

		expect(screen.getByText("شرکت ثبت‌شده 1")).toBeInTheDocument();
		expect(screen.getByText("شرکت ثبت‌شده 4")).toBeInTheDocument();
		expect(screen.queryByText("شرکت ثبت‌شده 5")).not.toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: /\+2/ }));

		expect(screen.getByText("شرکت ثبت‌شده 5")).toBeInTheDocument();
		expect(screen.getByText("شرکت ثبت‌شده 6")).toBeInTheDocument();
	});
});
