import type { ProCoreActionType } from "@ant-design/pro-components";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";
import type { ContractServicePath } from "../../../api/contracts.api";
import type { ContractCreateRouteState } from "../../../shared/utils/contract-routes";
import type { ContractListItemType } from "../../model/contracts.list.types";
import { BasicButton } from "#src/components";
import { TableActionDownloadIcon, TableActionEditIcon, TableActionEyeIcon, TableActionTrashIcon } from "#src/icons";
import { FileProtectOutlined, PlusCircleOutlined, PrinterOutlined } from "@ant-design/icons";
import { Popconfirm } from "antd";
import { memo } from "react";
import { buildContractEditPath } from "../../../shared/utils/contract-routes";
import { getContractDeleteWarnings, getContractPdfBlockReason } from "../../model/contract-list";
import { ContractDeleteConfirmTitle } from "./ContractDeleteConfirmTitle";

export interface ContractRowActionsCellProps {
	record: ContractListItemType
	action?: ProCoreActionType<object>
	service: ContractServicePath
	companyType: string
	perms: {
		canView: boolean
		canUpdate: boolean
		canDelete: boolean
		canCreate: boolean
		canSign: boolean
	}
	isDownloadingPdf: boolean
	onNew: (state: ContractCreateRouteState) => void
	onEdit: (path: string) => void
	onPreview: (path: string) => void
	onAdditionalInfo: (record: ContractListItemType) => void
	onDownloadPdf: (record: ContractListItemType) => void
	onSignFlow: (record: ContractListItemType) => void
	onDelete: (record: ContractListItemType, action?: ProCoreActionType<object>) => void
	t: TFunction<"translation", undefined>
}

export const ContractRowActionsCell = memo(({
	record,
	action,
	service,
	companyType,
	perms,
	isDownloadingPdf,
	onNew,
	onEdit,
	onPreview,
	onAdditionalInfo,
	onDownloadPdf,
	onSignFlow,
	onDelete,
	t,
}: ContractRowActionsCellProps) => {
	const actions = [] as ReactNode[];
	const pdfBlockReason = getContractPdfBlockReason(service, record.is_official);

	if (perms.canCreate) {
		const isSmsVendorRow = service === "sms/vendor";
		actions.push(
			<BasicButton
				key="create"
				type="link"
				size="large"
				title={t("contract.list.actions.createFromRow")}
				icon={<PlusCircleOutlined />}
				onClick={() => onNew({
					serviceId: record.service_id,
					companyId: isSmsVendorRow ? null : record.company_id,
					companyType: companyType || null,
					counterpartyType: isSmsVendorRow ? "gov_ops" : service === "sms/client" ? "partners" : null,
				})}
			/>,
		);
	}

	if (perms.canUpdate) {
		actions.push(
			<BasicButton
				key="edit"
				type="link"
				size="large"
				title={t("contract.list.actions.edit")}
				icon={<TableActionEditIcon />}
				onClick={() => onEdit(buildContractEditPath({ contractId: record.id, service, serviceId: record.service_id, companyType }))}
			/>,
		);
	}

	if (perms.canView) {
		actions.push(
			<BasicButton
				key="preview"
				type="link"
				size="large"
				title={t("contract.list.actions.preview")}
				icon={<TableActionEyeIcon />}
				onClick={() => onPreview(`/contracts/${record.id}/preview?service=${encodeURIComponent(service)}&serviceId=${record.service_id}&companyType=${encodeURIComponent(companyType)}`)}
			/>,
		);

		actions.push(
			<BasicButton
				key="additional-info"
				type="link"
				size="large"
				title={t("contract.additionalInfo.panelTitle", "اطلاعات تکمیلی و تضمین‌ها")}
				icon={<FileProtectOutlined />}
				onClick={() => onAdditionalInfo(record)}
			/>,
		);

		actions.push(
			<BasicButton
				key="pdf"
				type="link"
				size="large"
				title={pdfBlockReason ? t(`contract.list.pdfDisabled.${pdfBlockReason}`) : t("contract.list.actions.downloadPdf")}
				icon={<TableActionDownloadIcon />}
				disabled={pdfBlockReason !== null}
				loading={isDownloadingPdf}
				onClick={() => onDownloadPdf(record)}
			/>,
		);
	}

	if (perms.canSign) {
		actions.push(
			<BasicButton
				key="print"
				type="link"
				size="large"
				title={t("contract.list.actions.print")}
				icon={<PrinterOutlined />}
				onClick={() => onSignFlow(record)}
			/>,
		);
	}

	if (perms.canDelete) {
		actions.push(
			<Popconfirm
				key="delete"
				destroyOnHidden
				title={() => (
					<ContractDeleteConfirmTitle
						title={t("common.confirmDelete")}
						warnings={getContractDeleteWarnings(record)}
					/>
				)}
				okText={t("common.confirm")}
				cancelText={t("common.cancel")}
				onConfirm={() => onDelete(record, action)}
			>
				<BasicButton type="link" size="large" title={t("contract.edit.delete")} icon={<TableActionTrashIcon />} />
			</Popconfirm>,
		);
	}

	return (
		<div className="flex items-center justify-center flex-nowrap whitespace-nowrap gap-0.5">
			{actions}
		</div>
	);
}, (prev, next) => {
	return (
		prev.record.id === next.record.id
		&& prev.record.is_official === next.record.is_official
		&& prev.isDownloadingPdf === next.isDownloadingPdf
		&& prev.service === next.service
		&& prev.companyType === next.companyType
		&& prev.perms === next.perms
	);
});
