import type { ActionType, ProColumns, ProCoreActionType, ProFormInstance } from "@ant-design/pro-components";

import type { ContractServicePath } from "../../api/contracts.api";
import type { ContractCreateRouteState } from "../../shared/utils/contract-routes";
import type { ContractListFormParams } from "../model/contract-list";
import type { ContractListItemType, ContractPeriodStatus } from "../model/contracts.list.types";
import { BasicContent, BasicTable } from "#src/components";
import { sortToOrdering } from "#src/components/basic-table/sort";

import { ContractAdditionalInfoModal } from "#src/features/contract/additional-info";
import { companiesByServiceQuery, servicesQuery } from "#src/features/contract/shared/queries/contract.queries";
import { useAccess } from "#src/hooks";
import { getRequestErrorMessage, isServerErrorHandled } from "#src/utils/request/error-response";
import { ExclamationCircleOutlined, PlusCircleOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Modal, Tag, theme } from "antd";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { checkOfficialPdfStatus, fetchContractDetail, fetchContractPrintData, fetchContractsList, fetchDeleteContract, fetchSignFlowPreview } from "../../api/contracts.api";
import { getContractAccessCompanyType } from "../../shared/model/company-type-options";
import { isTelecomFrameCode } from "../../shared/services/telecom-frame/telecom-frame.types";
import { companyTypeMatches, pickCompanyTypeToken } from "../../shared/utils";
import { buildGuaranteeAddendumOptions } from "../model/contract-addenda-tree";
import {
	CONTRACT_LIST_DEFAULT_PAGE_SIZE,
	CONTRACT_LIST_PAGE_SIZE_OPTIONS,
	CONTRACT_LIST_SORT_ALIASES,
	getContractDeleteWarnings,
	resolveListServicePath,
	toContractListQuery,
	toFilterFormValues,
} from "../model/contract-list";
import { useContractAddendaTableStyles } from "./components/contract-addenda-table.styles";
import { ContractAddendaExpandedRow } from "./components/ContractAddendaExpandedRow";
import { ContractRowActionsCell } from "./components/ContractRowActionsCell";
import { ContractTemplatePrintModal } from "./components/ContractTemplatePrintModal";
import { SignFlowPreviewModal } from "./components/SignFlowPreviewModal";
import { getContractColumns } from "./constants";
import { openContractPdfPrint } from "./utils/contract-pdf";

function extractSignFlowId(realSignFlow: any): number | string | null {
	if (realSignFlow === null || realSignFlow === undefined || realSignFlow === false) {
		return null;
	}
	if (typeof realSignFlow === "number" || typeof realSignFlow === "string") {
		return realSignFlow;
	}
	if (typeof realSignFlow === "object") {
		const candidate = realSignFlow.id ?? realSignFlow.sign_flow_id ?? realSignFlow.flow_id;
		if (candidate !== null && candidate !== undefined && candidate !== "") {
			return candidate;
		}
	}
	return null;
}

export default function ContractListPage() {
	const { t } = useTranslation();
	const { token } = theme.useToken();
	const { modal } = App.useApp();
	const addendaTableClasses = useContractAddendaTableStyles();
	const {
		hasDomainPermission,
		hasDomainPermissionByServiceId,
		getPermittedCompanyTypes,
		getPermittedServiceIds,
	} = useAccess();
	const navigate = useNavigate();
	const actionRef = useRef<ActionType>(null);
	const formRef = useRef<ProFormInstance | undefined>(undefined);
	const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
	const [selectedTrafficCompanyType, setSelectedTrafficCompanyType] = useState<string | null>(null);
	const [selectedSmsParty, setSelectedSmsParty] = useState<"vendor" | "client" | null>(null);
	const [selectedPeriodStatus, setSelectedPeriodStatus] = useState<ContractPeriodStatus | null>(null);
	const [downloadingPdfId, setDownloadingPdfId] = useState<number | null>(null);
	const [printModalOpen, setPrintModalOpen] = useState(false);
	const [printRecord, setPrintRecord] = useState<ContractListItemType | null>(null);
	const [printAddendumGroupId, setPrintAddendumGroupId] = useState<string | null>(null);
	const [signFlowModalOpen, setSignFlowModalOpen] = useState(false);
	const [signFlowLoading, setSignFlowLoading] = useState(false);
	const [signFlowData, setSignFlowData] = useState<any>(null);
	const [additionalInfoRecord, setAdditionalInfoRecord] = useState<ContractListItemType | null>(null);
	const [deleteTarget, setDeleteTarget] = useState<ContractListItemType | null>(null);
	const [deleteLoading, setDeleteLoading] = useState(false);

	const canCreateContracts = hasDomainPermission("contracts", "create");
	const permittedViewServiceIdList = getPermittedServiceIds("contracts", "view");
	const permittedViewServiceIds = useMemo(
		() => new Set(permittedViewServiceIdList),
		[permittedViewServiceIdList.join(",")],
	);

	const services = useQuery(servicesQuery());

	useEffect(() => {
		if (!selectedServiceId) {
			return;
		}
		if (!permittedViewServiceIds.has(selectedServiceId)) {
			// eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
			setSelectedServiceId(null);
			// eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
			setSelectedTrafficCompanyType(null);
			formRef.current?.setFieldsValue({
				service_id: undefined,
				company_id: undefined,
				company_type: undefined,
				is_official: undefined,
				sms_party: undefined,
			});
		}
	}, [selectedServiceId, permittedViewServiceIdList.join(",")]);

	const serviceCodeById = useMemo(() => {
		const m = new Map<number, string>();
		(services.data?.results ?? []).forEach((s: any) => {
			const id = Number(s?.id);
			const code = typeof s?.code === "string" ? s.code : null;
			if (Number.isFinite(id) && code)
				m.set(id, code);
		});
		return m;
	}, [services.data]);

	const resolveServicePath = useCallback((row: ContractListItemType): ContractServicePath =>
		resolveListServicePath(row, serviceCodeById.get(Number(row.service_id))), [serviceCodeById]);

	const additionalInfoService = additionalInfoRecord ? resolveServicePath(additionalInfoRecord) : null;
	const additionalInfoDetail = useQuery({
		queryKey: ["contracts", "detail", additionalInfoService, additionalInfoRecord?.id],
		queryFn: () => fetchContractDetail(additionalInfoService!, additionalInfoRecord!.id),
		enabled: additionalInfoService != null,
		staleTime: 30_000,
	});
	const guaranteeAddendumOptions = useMemo(
		() => additionalInfoService ? buildGuaranteeAddendumOptions(additionalInfoDetail.data?.addenda, additionalInfoService) : [],
		[additionalInfoDetail.data, additionalInfoService],
	);
	// the list rows carry no service name, but the contract PDF prints it
	const withServiceName = useCallback((row: ContractListItemType): ContractListItemType => ({
		...row,
		service_name: (services.data?.results ?? []).find((service: any) => Number(service?.id) === Number(row.service_id))?.name ?? row.service_name,
	}), [services.data]);

	const selectedService = useMemo(() => {
		if (!selectedServiceId)
			return null;
		return services.data?.results?.find((x: any) => x.id === selectedServiceId) ?? null;
	}, [selectedServiceId, services.data]);

	const selectedServiceCode = typeof selectedService?.code === "string" ? selectedService.code.trim().toLowerCase() : null;
	const isTrafficService = selectedServiceCode === "traffic";
	const isSmsService = selectedServiceCode === "sms";
	const isCompanyTypeService = selectedServiceCode === "traffic" || selectedServiceCode === "sms" || selectedServiceCode === "psp" || selectedServiceCode === "sales_agency" || selectedServiceCode === "sales-agency";
	const hasServiceOfKind = (matches: (code: string) => boolean) =>
		(services.data?.results ?? []).some((service: any) => matches(String(service?.code ?? "").trim().toLowerCase()));
	// Old: with a service selected only that service decides, otherwise any visible service of that kind does.
	const showCompanyTypeColumn = selectedServiceId
		? isCompanyTypeService || isTelecomFrameCode(selectedServiceCode)
		: hasServiceOfKind(code => ["traffic", "sms", "psp", "sales_agency", "sales-agency"].includes(code) || isTelecomFrameCode(code));
	const permittedTrafficCompanyTypeOptions = useMemo(
		() => isCompanyTypeService ? getPermittedCompanyTypes("contracts", "view", selectedServiceId) : [],
		[isCompanyTypeService, selectedServiceId, getPermittedCompanyTypes],
	);

	useEffect(() => {
		if (!isCompanyTypeService || !selectedTrafficCompanyType) {
			return;
		}
		if (permittedTrafficCompanyTypeOptions.some(item => item.key === selectedTrafficCompanyType)) {
			return;
		}

		// eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
		setSelectedTrafficCompanyType(null);
		formRef.current?.setFieldsValue({
			company_type: undefined,
			company_id: undefined,
		});
	}, [isCompanyTypeService, isSmsService, selectedSmsParty, selectedTrafficCompanyType, permittedTrafficCompanyTypeOptions]);

	const companies = useQuery(companiesByServiceQuery(selectedServiceId, { includeInternal: true }));

	const serviceOptions = useMemo(
		() =>
			(services.data?.results ?? [])
				.filter((service: any) => permittedViewServiceIds.has(Number(service.id)))
				.map((service: any) => ({ label: service.name, value: service.id })),
		[services.data, permittedViewServiceIdList.join(",")],
	);

	const companyOptions = useMemo(() => {
		const list = companies.data?.results ?? [];

		if (isCompanyTypeService) {
			if (!selectedTrafficCompanyType)
				return [];
			return list
				.filter((c: any) => companyTypeMatches(c.company_type, selectedTrafficCompanyType))
				.map((c: any) => ({ label: c.name, value: c.id }));
		}

		return list.map((c: any) => ({ label: c.name, value: c.id }));
	}, [companies.data, isCompanyTypeService, selectedTrafficCompanyType]);

	const isCompanyDisabled
		= !selectedServiceId || companies.isLoading || (isCompanyTypeService && !selectedTrafficCompanyType) || (isSmsService && selectedSmsParty === "vendor");

	const companyPlaceholder
		= !selectedServiceId
			? t("contract.companyPlaceholder.selectServiceFirst")
			: companies.isLoading
				? t("contract.companyPlaceholder.loading")
				: isCompanyTypeService && !selectedTrafficCompanyType
					? t("contract.companyPlaceholder.selectCompanyTypeFirst")
					: t("contract.companyPlaceholder.select");

	const clearDependentFilters = () => {
		setSelectedSmsParty(null);
		formRef.current?.setFieldsValue({
			company_id: undefined,
			company_type: undefined,
			is_official: undefined,
			sms_party: undefined,
		});
	};
	const getRowCompanyType = useCallback((row: ContractListItemType) => pickCompanyTypeToken(row.company_type), []);

	// Single-option filters are picked automatically (old behaviour); the form is re-submitted to apply them.
	const autoSelectFilter = (values: Record<string, string | number>) => {
		formRef.current?.setFieldsValue(toFilterFormValues(values));
		formRef.current?.submit();
	};

	useEffect(() => {
		if (!selectedServiceId && serviceOptions.length === 1) {
			// eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
			setSelectedServiceId(Number(serviceOptions[0].value));
			autoSelectFilter({ service_id: serviceOptions[0].value });
		}
	}, [selectedServiceId, serviceOptions]);

	useEffect(() => {
		if (isCompanyTypeService && !(isSmsService && selectedSmsParty === "vendor") && !selectedTrafficCompanyType && permittedTrafficCompanyTypeOptions.length === 1) {
			const [only] = permittedTrafficCompanyTypeOptions;
			// eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
			setSelectedTrafficCompanyType(only.key);
			autoSelectFilter({ company_type: only.key });
		}
	}, [isCompanyTypeService, isSmsService, selectedSmsParty, selectedTrafficCompanyType, permittedTrafficCompanyTypeOptions]);

	useEffect(() => {
		if (!isCompanyDisabled && companyOptions.length === 1 && !formRef.current?.getFieldValue("company_id"))
			autoSelectFilter({ company_id: companyOptions[0].value });
	}, [isCompanyDisabled, companyOptions]);

	const getRowAccessCompanyType = useCallback((row: ContractListItemType) => getContractAccessCompanyType(resolveServicePath(row), getRowCompanyType(row)), [getRowCompanyType, resolveServicePath]);

	const rowPermissionsCache = useMemo(() => new Map<string, {
		canView: boolean
		canUpdate: boolean
		canDelete: boolean
		canCreate: boolean
		canSign: boolean
	}>(), [hasDomainPermissionByServiceId]);

	const getRowPermissions = useCallback((row: ContractListItemType) => {
		const serviceId = Number(row.service_id);
		const accessCompanyType = getRowAccessCompanyType(row);
		const cacheKey = `${serviceId}:${accessCompanyType}`;
		let cached = rowPermissionsCache.get(cacheKey);
		if (!cached) {
			const canView = hasDomainPermissionByServiceId("contracts", "view", serviceId, accessCompanyType);
			const canUpdate = hasDomainPermissionByServiceId("contracts", "update", serviceId, accessCompanyType);
			const canDelete = hasDomainPermissionByServiceId("contracts", "delete", serviceId, accessCompanyType);
			const canCreate = hasDomainPermissionByServiceId("contracts", "create", serviceId, accessCompanyType);
			const canSign = hasDomainPermissionByServiceId("contracts", "sign", serviceId, accessCompanyType) || canUpdate;
			cached = { canView, canUpdate, canDelete, canCreate, canSign };
			rowPermissionsCache.set(cacheKey, cached);
		}
		return cached;
	}, [getRowAccessCompanyType, hasDomainPermissionByServiceId, rowPermissionsCache]);

	const canDeleteRow = useCallback((row: ContractListItemType) => getRowPermissions(row).canDelete, [getRowPermissions]);
	const canSignRow = useCallback((row: ContractListItemType) => getRowPermissions(row).canSign, [getRowPermissions]);

	const handleDeleteRow = useCallback(async (row: ContractListItemType, action?: ProCoreActionType<object>) => {
		if (!canDeleteRow(row)) {
			window.$message?.warning(t("contract.list.message.noDeleteAccess"));
			return;
		}
		await fetchDeleteContract(resolveServicePath(row), row.id);
		await action?.reload?.();
		window.$message?.success(t("common.deleteSuccess"));
	}, [canDeleteRow, resolveServicePath, t]);

	const handleDownloadPdf = useCallback(async (row: ContractListItemType) => {
		setDownloadingPdfId(row.id);
		try {
			const detail = await fetchContractDetail(resolveServicePath(row), row.id);
			openContractPdfPrint({ record: withServiceName(row), detail });
		}
		catch (error: any) {
			if (error?.message === "POPUP_BLOCKED") {
				window.$message?.error(t("contract.list.message.popupBlocked"));
				return;
			}
			window.$message?.error(t("contract.list.message.downloadFailed"));
		}
		finally {
			setDownloadingPdfId(null);
		}
	}, [resolveServicePath, t, withServiceName]);

	const showActiveSignFlowModal = useCallback((signFlowId: number | string | null) => {
		const confirmFn = modal?.confirm ?? window.$modal?.confirm ?? Modal.confirm;
		confirmFn({
			title: t("contract.list.activeSignFlow.title"),
			icon: <ExclamationCircleOutlined />,
			content: t("contract.list.activeSignFlow.content"),
			okText: t("contract.list.activeSignFlow.ok"),
			cancelText: t("common.cancel"),
			onOk: () => {
				if (signFlowId !== null && signFlowId !== undefined) {
					navigate(`/contracts/sign-flows/${signFlowId}`);
				}
				else {
					navigate("/contracts/sign-flows");
				}
			},
		});
	}, [modal, navigate, t]);

	const handleSignFlowClick = useCallback(async (record: ContractListItemType, addendumGroupId?: string | null) => {
		try {
			const service = resolveServicePath(record);
			const printData = await fetchContractPrintData(service, record.id, addendumGroupId);
			const activeSignFlow = printData?.real_sign_flow;

			if (activeSignFlow !== null && activeSignFlow !== undefined) {
				const signFlowId = extractSignFlowId(activeSignFlow);
				showActiveSignFlowModal(signFlowId);
				return;
			}

			const status = await checkOfficialPdfStatus(service, record.id, addendumGroupId);
			if (status?.real_sign_flow !== null && status?.real_sign_flow !== undefined) {
				const signFlowId = extractSignFlowId(status.real_sign_flow);
				showActiveSignFlowModal(signFlowId);
				return;
			}

			if (!status.can_upload && status.has_official_pdf) {
				window.$message?.warning(t("contract.list.message.officialUploaded"));
				return;
			}
		}
		catch (error) {
			console.error(error);
			window.$message?.error(t("contract.list.message.officialStatusFailed"));
			return;
		}

		setPrintRecord(record);
		setPrintAddendumGroupId(addendumGroupId ?? null);
		setSignFlowLoading(true);
		setSignFlowModalOpen(true);
		try {
			const data = await fetchSignFlowPreview(resolveServicePath(record), record.id, addendumGroupId);
			const previewActiveSignFlow = data?.real_sign_flow;
			const previewSignFlowId = extractSignFlowId(previewActiveSignFlow)
			  ?? (data?.has_active_flow && data?.active_flow_id ? data.active_flow_id : null);

			if (previewActiveSignFlow != null) {
				setSignFlowModalOpen(false);
				showActiveSignFlowModal(previewSignFlowId);
				return;
			}

			if (data?.has_active_flow && data?.active_flow_id) {
				setSignFlowModalOpen(false);
				showActiveSignFlowModal(data.active_flow_id);
				return;
			}

			setSignFlowData(data);
		}
		catch (err) {
			console.error(err);
			if (!isServerErrorHandled(err))
				window.$message?.error(t("contract.list.message.signFlowFailed"));
			setSignFlowModalOpen(false);
		}
		finally {
			setSignFlowLoading(false);
		}
	}, [resolveServicePath, showActiveSignFlowModal, t]);

	const baseColumns = useMemo(
		() =>
			getContractColumns({
				t,
				selectedServiceId,
				setSelectedServiceId: (v) => {
					setSelectedServiceId(v);
					setSelectedTrafficCompanyType(null);
					clearDependentFilters();
					actionRef.current?.reload?.();
				},
				isTrafficService: !!isTrafficService,
				isCompanyTypeService: !!isCompanyTypeService,
				isSmsService: !!isSmsService,
				selectedSmsParty,
				setSelectedSmsParty: (v) => {
					setSelectedSmsParty(v);
					setSelectedTrafficCompanyType(null);
					formRef.current?.setFieldsValue({ company_type: undefined, company_id: undefined });
				},
				showCompanyTypeColumn,
				selectedTrafficCompanyType,
				setSelectedTrafficCompanyType: (v) => {
					setSelectedTrafficCompanyType(v);
					formRef.current?.setFieldsValue({ company_id: undefined });
					actionRef.current?.reload?.();
				},
				permittedTrafficCompanyTypeOptions,
				serviceOptions,
				companyOptions,
				isCompanyDisabled,
				companyPlaceholder,
				selectedPeriodStatus,
				onPeriodStatusChange: (v) => {
					setSelectedPeriodStatus(v);
					if (v !== "ended") {
						formRef.current?.setFieldsValue({ ended_from: undefined });
					}
				},
				onServiceFilterChange: clearDependentFilters,
			}),
		[
			t,
			selectedServiceId,
			isTrafficService,
			isCompanyTypeService,
			isSmsService,
			selectedSmsParty,
			showCompanyTypeColumn,
			selectedTrafficCompanyType,
			permittedTrafficCompanyTypeOptions,
			serviceOptions,
			companyOptions,
			isCompanyDisabled,
			companyPlaceholder,
			selectedPeriodStatus,
		],
	);

	const handleNavigateNew = useCallback((state: ContractCreateRouteState) => {
		navigate("/contracts/new", { state });
	}, [navigate]);

	const handleNavigateEdit = useCallback((path: string) => {
		navigate(path);
	}, [navigate]);

	const handleNavigatePreview = useCallback((path: string) => {
		navigate(path);
	}, [navigate]);

	const handleOpenAdditionalInfo = useCallback((record: ContractListItemType) => {
		setAdditionalInfoRecord(record);
	}, []);

	const handleRequestDelete = useCallback((record: ContractListItemType) => {
		setDeleteTarget(record);
	}, []);

	const columns: ProColumns<ContractListItemType>[] = useMemo(() => {
		return [
			...baseColumns,
			{
				title: t("common.action"),
				valueType: "option",
				key: "option",
				width: 80,
				fixed: "right",
				align: "center",
				render: (_, record) => (
					<ContractRowActionsCell
						record={record}
						service={resolveServicePath(record)}
						companyType={getRowCompanyType(record) ?? ""}
						perms={getRowPermissions(record)}
						isDownloadingPdf={downloadingPdfId === record.id}
						onNew={handleNavigateNew}
						onEdit={handleNavigateEdit}
						onPreview={handleNavigatePreview}
						onAdditionalInfo={handleOpenAdditionalInfo}
						onDownloadPdf={handleDownloadPdf}
						onSignFlow={handleSignFlowClick}
						onDelete={handleRequestDelete}
						t={t}
					/>
				),
			},
		];
	}, [
		baseColumns,
		downloadingPdfId,
		getRowCompanyType,
		getRowPermissions,
		handleDownloadPdf,
		handleNavigateEdit,
		handleNavigateNew,
		handleNavigatePreview,
		handleOpenAdditionalInfo,
		handleRequestDelete,
		handleSignFlowClick,
		resolveServicePath,
		t,
	]);

	const expandableConfig = useMemo(() => ({
		columnWidth: token.controlHeight,
		rowExpandable: (record: ContractListItemType) => Number(record.addenda_count) > 0,
		expandedRowRender: (record: ContractListItemType) => (
			<ContractAddendaExpandedRow
				contract={withServiceName(record)}
				service={resolveServicePath(record)}
				onPrint={canSignRow(record) ? addendumGroupId => handleSignFlowClick(record, addendumGroupId) : undefined}
			/>
		),
	}), [token.controlHeight, serviceCodeById, services.data]);

	const paginationConfig = useMemo(() => ({
		defaultPageSize: CONTRACT_LIST_DEFAULT_PAGE_SIZE,
		pageSizeOptions: CONTRACT_LIST_PAGE_SIZE_OPTIONS,
	}), []);

	const columnsStateConfig = useMemo(() => ({
		persistenceKey: "contract-list-columns",
		persistenceType: "localStorage" as const,
	}), []);

	const searchConfig = useMemo(() => ({
		defaultCollapsed: false,
	}), []);

	return (
		<BasicContent className="h-full">
			<BasicTable<ContractListItemType>
				rootClassName={addendaTableClasses.contractTable}
				filterTitle={t("contract.list.page.filterTitle")}
				filterSubtitle={t("contract.list.page.filterSubtitle")}
				tableSubtitle={t("contract.list.page.tableSubtitle")}
				rowKey="id"
				columns={columns}
				expandable={expandableConfig}
				actionRef={actionRef}
				formRef={formRef}
				search={searchConfig}
				dateFormatter={false}

				onReset={() => {
					formRef.current?.resetFields();
					setSelectedServiceId(null);
					setSelectedTrafficCompanyType(null);
					setSelectedPeriodStatus(null);
					clearDependentFilters();
					actionRef.current?.reload?.();
				}}

				request={async (params, sort) => {
					try {
						const responseData = await fetchContractsList(
							toContractListQuery(params as ContractListFormParams, sortToOrdering(sort, CONTRACT_LIST_SORT_ALIASES)),
						);

						return {
							...responseData,
							data: responseData.results,
							total: responseData.count,
						};
					}
					catch (error) {
						if (!isServerErrorHandled(error)) {
							window.$message?.error(await getRequestErrorMessage(error, t("contract.list.message.loadFailed")));
						}
						return {
							data: [],
							success: false,
							total: 0,
						};
					}
				}}
				pagination={paginationConfig}
				columnsState={columnsStateConfig}
				headerTitle={t("contract.tableTitle.listTitle")}
				toolBarRender={() => {
					if (!canCreateContracts) {
						return [];
					}
					return [
						<Button
							key="addNewContract"
							icon={<PlusCircleOutlined />}
							type="primary"
							onClick={() => navigate("/contracts/new")}
						>
							{t("common.addNewContract")}
						</Button>,
					];
				}}
			/>
			<SignFlowPreviewModal
				open={signFlowModalOpen}
				onClose={() => setSignFlowModalOpen(false)}
				loading={signFlowLoading}
				data={signFlowData}
				onStart={() => {
					setSignFlowModalOpen(false);
					setPrintModalOpen(true);
				}}
			/>
			<ContractTemplatePrintModal
				open={printModalOpen}
				onClose={() => {
					setPrintModalOpen(false);
					setPrintRecord(null);
					setPrintAddendumGroupId(null);
				}}
				onSuccess={(signFlowId) => {
					setPrintModalOpen(false);
					setPrintRecord(null);
					setPrintAddendumGroupId(null);
					actionRef.current?.reload?.();
					if (signFlowId) {
						navigate(`/contracts/sign-flows/${signFlowId}`);
					}
					else {
						navigate("/contracts/sign-flows");
					}
				}}
				record={printRecord}
				addendumGroupId={printAddendumGroupId}
				service={printRecord ? resolveServicePath(printRecord) : null}
				companyType={printRecord ? getRowCompanyType(printRecord) : null}
			/>
			{additionalInfoRecord && (
				<ContractAdditionalInfoModal
					open={Boolean(additionalInfoRecord)}
					onClose={() => setAdditionalInfoRecord(null)}
					contractId={additionalInfoRecord.id}
					serviceId={additionalInfoRecord.service_id}
					servicePath={resolveServicePath(additionalInfoRecord)}
					companyType={getRowCompanyType(additionalInfoRecord)}
					contractNumber={additionalInfoRecord.contract_number}
					scope="contract"
					addendumOptions={guaranteeAddendumOptions}
				/>
			)}
			<Modal
				open={Boolean(deleteTarget)}
				centered
				width={440}
				title={(
					<div className="flex items-center gap-2.5 pe-6">
						<span
							className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base"
							style={{
								backgroundColor: token.colorErrorBg,
								color: token.colorError,
							}}
						>
							<ExclamationCircleOutlined />
						</span>
						<span className="text-base font-semibold">{t("common.confirmDelete")}</span>
					</div>
				)}
				okText={t("common.confirm")}
				cancelText={t("common.cancel")}
				okButtonProps={{ danger: true, loading: deleteLoading }}
				onCancel={() => {
					if (!deleteLoading) {
						setDeleteTarget(null);
					}
				}}
				onOk={async () => {
					if (!deleteTarget) {
						return;
					}
					setDeleteLoading(true);
					try {
						await handleDeleteRow(deleteTarget, actionRef.current ?? undefined);
						setDeleteTarget(null);
					}
					finally {
						setDeleteLoading(false);
					}
				}}
			>
				{deleteTarget && (
					<div className="pt-2 pb-1 flex flex-col gap-3">
						{deleteTarget.contract_number && (
							<div className="flex items-center gap-2 text-sm">
								<span style={{ color: token.colorTextSecondary }}>
									{t("contract.list.column.contractNumber")}
									:
								</span>
								<Tag className="!m-0 font-mono" dir="ltr">
									{deleteTarget.contract_number}
								</Tag>
							</div>
						)}
						{(() => {
							const warnings = getContractDeleteWarnings(deleteTarget);
							if (warnings.length === 0) {
								return null;
							}
							return (
								<Alert
									type="warning"
									showIcon
									message={(
										<div className="flex flex-col gap-1 text-xs leading-relaxed">
											{warnings.map(warning => (
												<span key={warning}>{t(`contract.list.deleteWarning.${warning}`)}</span>
											))}
										</div>
									)}
								/>
							);
						})()}
					</div>
				)}
			</Modal>
		</BasicContent>
	);
}
