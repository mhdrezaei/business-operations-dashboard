import { getMainScrollContainer } from "#src/layout/constants";
import { usePreferencesStore } from "#src/store";
import { act, fireEvent, render } from "@testing-library/react";
import { ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BasicTable } from "./index";

const capturedProTableProps: Array<Record<string, any>> = [];
let resizeObserverCallbacks: Array<() => void> = [];
let observeCount = 0;

vi.mock("@ant-design/pro-components", () => ({
	ProTable: (props: Record<string, any>) => {
		capturedProTableProps.push(props);
		return (
			<div className={props.rootClassName}>
				<div className="ant-table-body" />
			</div>
		);
	},
}));

describe("basicTable", () => {
	beforeEach(() => {
		capturedProTableProps.length = 0;
		resizeObserverCallbacks = [];
		observeCount = 0;

		vi.stubGlobal(
			"ResizeObserver",
			class MockResizeObserver {
				private cb: () => void;
				constructor(cb: () => void) {
					this.cb = cb;
					resizeObserverCallbacks.push(cb);
				}

				observe() {
					observeCount += 1;
				}

				disconnect() {}
				unobserve() {}
			},
		);
	});

	it("does not attach ResizeObserver when adaptive is disabled and keeps ProTable prop references stable", () => {
		const columns = [{ title: "Name", dataIndex: "name" }];
		const { rerender } = render(
			<ConfigProvider>
				<BasicTable columns={columns} dataSource={[]} />
			</ConfigProvider>,
		);

		expect(observeCount).toBe(0);
		const countAfterMount = capturedProTableProps.length;
		const first = capturedProTableProps[countAfterMount - 1];

		// Unrelated store update should not re-render BasicTable
		act(() => {
			usePreferencesStore.setState({ transitionEnable: false });
		});
		expect(capturedProTableProps).toHaveLength(countAfterMount);

		// Re-render with identical props -> ProTable receives identical memoized prop references
		rerender(
			<ConfigProvider>
				<BasicTable columns={columns} dataSource={[]} />
			</ConfigProvider>,
		);
		expect(capturedProTableProps).toHaveLength(countAfterMount + 1);
		const second = capturedProTableProps[countAfterMount];
		expect(second.scroll).toBe(first.scroll);
		expect(second.pagination).toBe(first.pagination);
		expect(second.loading).toBe(first.loading);
		expect(second.search).toBe(first.search);
		expect(second.form).toBe(first.form);
		expect(second.options).toBe(first.options);
		expect(second.expandable).toBe(first.expandable);
		expect(second.headerTitle).toBe(first.headerTitle);
		expect(second.sticky).toBe(first.sticky);
		expect(first.sticky).toEqual({ getContainer: getMainScrollContainer });
		expect(first.scroll.y).toBeUndefined();
		expect(first.className).toContain("sticky-header-table");
	});

	it("observes resize only when adaptive is enabled and skips redundant scrollY updates", () => {
		const columns = [{ title: "Name", dataIndex: "name" }];
		vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
			cb(0);
			return 1;
		});
		vi.stubGlobal("cancelAnimationFrame", () => {});

		let wrapperHeight = 600;
		const rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
			if (this.classList.contains("basic-table-shell")) {
				return { top: 100, height: wrapperHeight, width: 800, left: 0, right: 800, bottom: 100 + wrapperHeight, x: 0, y: 100, toJSON: () => {} } as DOMRect;
			}
			return { top: 200, height: 300, width: 800, left: 0, right: 800, bottom: 500, x: 0, y: 200, toJSON: () => {} } as DOMRect;
		});

		render(
			<ConfigProvider>
				<BasicTable adaptive columns={columns} dataSource={[]} />
			</ConfigProvider>,
		);

		expect(observeCount).toBe(1);
		const renderCountAfterMount = capturedProTableProps.length;

		// Same bodyHeight on resize (e.g. content grew from 600 to 900 while top stayed 200) -> no re-render
		wrapperHeight = 900;
		act(() => {
			resizeObserverCallbacks.forEach(cb => cb());
		});
		expect(capturedProTableProps).toHaveLength(renderCountAfterMount);

		// Hidden/detached KeepAlive (0x0) -> skipped, no re-render
		wrapperHeight = 0;
		act(() => {
			resizeObserverCallbacks.forEach(cb => cb());
		});
		expect(capturedProTableProps).toHaveLength(renderCountAfterMount);

		rectSpy.mockRestore();
	});

	it("renders the filter box collapsed by default and toggles open on click", () => {
		const columns = [{ title: "Name", dataIndex: "name" }];
		const { container, getByRole } = render(
			<ConfigProvider>
				<BasicTable columns={columns} dataSource={[]} />
			</ConfigProvider>,
		);

		const shell = container.querySelector(".basic-table-shell");
		expect(shell).not.toBeNull();
		expect(shell?.classList.contains("basic-table-shell--collapsed")).toBe(true);

		const toggleButton = getByRole("button", { name: "باز کردن فیلترها" });
		expect(toggleButton.getAttribute("aria-expanded")).toBe("false");

		fireEvent.click(toggleButton);
		expect(shell?.classList.contains("basic-table-shell--collapsed")).toBe(false);
		expect(getByRole("button", { name: "بستن فیلترها" }).getAttribute("aria-expanded")).toBe("true");
	});
});
