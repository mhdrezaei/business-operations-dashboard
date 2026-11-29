import { fireEvent, render, screen } from "@testing-library/react";
import { ConfigProvider } from "antd";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CompanyContractsCard from "./CompanyContractsCard";
import "#src/locales";

const mockNavigate = vi.fn();
vi.mock("react-router", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
		useNavigate: () => mockNavigate,
	};
});

const mockAccessState = {
	canViewContracts: true,
	canUpdateContracts: true,
};

vi.mock("#src/hooks", async (importOriginal) => {
	const actual = await importOriginal<any>();
	return {
		...actual,
		// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
		useAccess: () => ({
			hasDomainPermissionByServiceId: (domain: string, action: string) => {
				if (domain === "contracts" && action === "view")
					return mockAccessState.canViewContracts;
				if (domain === "contracts" && action === "update")
					return mockAccessState.canUpdateContracts;
				return true;
			},
			getPermittedServiceIds: () => [1, 2, 3],
			getPermittedCompanyTypes: () => [{ key: "CP", value: "محتوا" }],
			hasCompanyCardAccess: () => true,
		}),
	};
});

vi.mock("#src/features/contract/shared/ui/ScopedCompanyContractsPanel", () => ({
	ScopedCompanyContractsPanel: (props: any) => (
		<div data-testid="scoped-contracts-panel" data-service={props.service} data-service-id={props.serviceId}>
			<span>پنل قراردادهای شرکت</span>
			{props.onEdit && (
				<button
					type="button"
					data-testid="edit-contract-btn"
					onClick={() => props.onEdit({ id: 101, service_id: props.serviceId })}
				>
					ویرایش قرارداد
				</button>
			)}
		</div>
	),
}));

function ContractsContainerHarness({
	colocationMode,
	serviceId = 1,
	serviceCode = "traffic",
	companyType = "CP",
	companyId = 50,
}: {
	colocationMode: "PARTNER" | "DATACENTER"
	serviceId?: number
	serviceCode?: string
	companyType?: string | null
	companyId?: number
}) {
	const isDatacenterMode = colocationMode === "DATACENTER";
	return (
		<div>
			{companyId && serviceId && !isDatacenterMode && (
				<CompanyContractsCard
					serviceId={serviceId}
					serviceCode={serviceCode}
					companyType={companyType}
					companyId={companyId}
				/>
			)}
			{companyId && isDatacenterMode && (
				<p>در این حالت فقط عملیات ایجاد، ویرایش و حذف نام دیتاسنتر فعال است.</p>
			)}
		</div>
	);
}

describe("companyContractsCard", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockAccessState.canViewContracts = true;
		mockAccessState.canUpdateContracts = true;
	});

	function renderCard(props: {
		serviceId?: number
		serviceCode?: string
		companyType?: string | null
		companyId?: number
	} = {}) {
		const fullProps = {
			serviceId: 1,
			serviceCode: "traffic",
			companyType: "CP",
			companyId: 50,
			...props,
		};

		return render(
			<ConfigProvider>
				<CompanyContractsCard {...fullProps} />
			</ConfigProvider>,
		);
	}

	it("renders ScopedCompanyContractsPanel when inputs and permissions are valid", () => {
		renderCard({ serviceId: 1, serviceCode: "traffic", companyType: "CP", companyId: 50 });

		const panel = screen.getByTestId("scoped-contracts-panel");
		expect(panel).toBeInTheDocument();
		expect(panel).toHaveAttribute("data-service", "traffic");
		expect(panel).toHaveAttribute("data-service-id", "1");
		expect(screen.getByText("پنل قراردادهای شرکت")).toBeInTheDocument();
	});

	it("hides when serviceCode cannot be resolved to a valid contract service path", () => {
		const { container } = renderCard({ serviceCode: "unsupported_service" });
		expect(container).toBeEmptyDOMElement();
	});

	it("hides when companyType is missing for company-type-scoped services (traffic, sms, psp)", () => {
		const { container: trafficContainer } = renderCard({ serviceCode: "traffic", companyType: null });
		expect(trafficContainer).toBeEmptyDOMElement();

		const { container: smsContainer } = renderCard({ serviceCode: "sms", companyType: null });
		expect(smsContainer).toBeEmptyDOMElement();

		const { container: pspContainer } = renderCard({ serviceCode: "psp", companyType: null });
		expect(pspContainer).toBeEmptyDOMElement();
	});

	it("renders for services that do not require companyType like telecom_frame", () => {
		renderCard({ serviceId: 2, serviceCode: "telecom_frame", companyType: null, companyId: 50 });

		const panel = screen.getByTestId("scoped-contracts-panel");
		expect(panel).toBeInTheDocument();
		expect(panel).toHaveAttribute("data-service", "telecom-frame");
	});

	it("hides when user lacks contracts view permission", () => {
		mockAccessState.canViewContracts = false;
		const { container } = renderCard();

		expect(container).toBeEmptyDOMElement();
	});

	it("navigates to contract edit route when edit button is clicked and user has update permission", () => {
		renderCard({ serviceId: 1, serviceCode: "traffic", companyType: "CP", companyId: 50 });

		const editBtn = screen.getByTestId("edit-contract-btn");
		expect(editBtn).toBeInTheDocument();

		fireEvent.click(editBtn);

		expect(mockNavigate).toHaveBeenCalledWith(
			"/contracts/edit?contractId=101&service=traffic&serviceId=1&companyType=CP",
		);
	});

	it("disables edit action when user lacks contracts update permission", () => {
		mockAccessState.canUpdateContracts = false;
		renderCard({ serviceId: 1, serviceCode: "traffic", companyType: "CP", companyId: 50 });

		expect(screen.queryByTestId("edit-contract-btn")).not.toBeInTheDocument();
	});

	it("hides contracts card in DATACENTER mode", () => {
		render(
			<ConfigProvider>
				<ContractsContainerHarness colocationMode="DATACENTER" />
			</ConfigProvider>,
		);

		expect(screen.queryByTestId("scoped-contracts-panel")).not.toBeInTheDocument();
		expect(screen.getByText("در این حالت فقط عملیات ایجاد، ویرایش و حذف نام دیتاسنتر فعال است.")).toBeInTheDocument();
	});

	it("shows contracts card in PARTNER mode", () => {
		render(
			<ConfigProvider>
				<ContractsContainerHarness colocationMode="PARTNER" />
			</ConfigProvider>,
		);

		expect(screen.getByTestId("scoped-contracts-panel")).toBeInTheDocument();
	});
});
