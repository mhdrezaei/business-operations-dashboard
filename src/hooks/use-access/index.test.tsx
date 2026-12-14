import { useUserStore } from "#src/store";
import { act, render, screen } from "@testing-library/react";
import KeepAlive from "keepalive-for-react";
import React, { useState } from "react";
import { createMemoryRouter, RouterProvider, useLocation, useOutlet } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { accessControlCodes, useAccess } from "./index";

describe("useAccess", () => {
	beforeEach(() => {
		useUserStore.getState().reset();
	});

	it("keeps returned references stable and ignores unrelated store updates", () => {
		let renderCount = 0;
		const snapshots: Array<ReturnType<typeof useAccess>> = [];

		function Probe({ tick }: { tick: number }) {
			renderCount += 1;
			const access = useAccess();
			snapshots.push(access);
			return <div data-testid="probe">{`${tick}:${String(access.isFullAdmin)}`}</div>;
		}

		const { rerender } = render(<Probe tick={1} />);
		expect(renderCount).toBe(1);

		// Re-render with unrelated prop change
		rerender(<Probe tick={2} />);
		expect(renderCount).toBe(2);
		expect(snapshots[1]).toBe(snapshots[0]);
		expect(snapshots[1].hasDomainPermission).toBe(snapshots[0].hasDomainPermission);
		expect(snapshots[1].hasDomainPermissionByServiceId).toBe(snapshots[0].hasDomainPermissionByServiceId);
		expect(snapshots[1].getPermittedCompanyTypes).toBe(snapshots[0].getPermittedCompanyTypes);
		expect(snapshots[1].getPermittedServiceIds).toBe(snapshots[0].getPermittedServiceIds);

		// Update unrelated store field -> should NOT trigger re-render
		act(() => {
			useUserStore.setState({ first_name: "Ali" });
		});
		expect(renderCount).toBe(2);

		// Update access-related store field -> SHOULD trigger re-render and reflect new value
		act(() => {
			useUserStore.setState({ roles: ["admin"] });
		});
		expect(renderCount).toBe(3);
		expect(snapshots[2].hasAccessByRoles("admin")).toBe(true);
		expect(snapshots[2].hasAccessByRoles("viewer")).toBe(false);
	});

	it("does not re-render cached KeepAlive pages on navigation and preserves route permissions", async () => {
		let pageARenderCount = 0;
		let pageAPermissionSnapshot = "";
		let triggerPageARerender: (() => void) | null = null;

		function CachedLayout() {
			const { pathname } = useLocation();
			const outlet = useOutlet();
			return (
				<KeepAlive max={20} activeCacheKey={pathname}>
					{outlet}
				</KeepAlive>
			);
		}

		function PageA() {
			pageARenderCount += 1;
			const [, setTick] = useState(0);
			triggerPageARerender = () => setTick(v => v + 1);
			const { hasAccessByCodes } = useAccess();
			pageAPermissionSnapshot = `${hasAccessByCodes(accessControlCodes.add)}:${hasAccessByCodes(accessControlCodes.delete)}`;
			return (
				<div data-testid="page-a">
					{pageAPermissionSnapshot}
				</div>
			);
		}

		function PageB() {
			const { hasAccessByCodes } = useAccess();
			return (
				<div data-testid="page-b">
					{`${hasAccessByCodes(accessControlCodes.add)}:${hasAccessByCodes(accessControlCodes.delete)}`}
				</div>
			);
		}

		const router = createMemoryRouter(
			[
				{
					path: "/",
					element: <CachedLayout />,
					children: [
						{
							path: "a",
							element: <PageA />,
							handle: { permissions: [accessControlCodes.add] },
						},
						{
							path: "b",
							element: <PageB />,
							handle: { permissions: [accessControlCodes.delete] },
						},
					],
				},
			],
			{ initialEntries: ["/a"] },
		);

		render(<RouterProvider router={router} />);
		expect(pageARenderCount).toBe(1);
		expect(pageAPermissionSnapshot).toBe("true:false");
		expect(screen.getByTestId("page-a").textContent).toBe("true:false");

		// Navigate to /b -> PageA is cached in KeepAlive and must NOT re-render
		await act(async () => {
			await router.navigate("/b");
		});
		expect(screen.getByTestId("page-b").textContent).toBe("false:true");
		expect(pageARenderCount).toBe(1);

		// Even if cached PageA re-renders for its own state while /b is active,
		// hasAccessByCodes must still evaluate against PageA's route permissions.
		act(() => {
			triggerPageARerender?.();
		});
		expect(pageARenderCount).toBe(2);
		expect(pageAPermissionSnapshot).toBe("true:false");
	});
});
