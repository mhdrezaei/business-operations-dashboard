import type { MenuProps } from "antd";
import type { TFunction } from "i18next";
import type { ContractServicePath } from "../../../api/contracts.api";
import type { ContractCreateRouteState } from "../../../shared/utils/contract-routes";
import type { ContractListItemType } from "../../model/contracts.list.types";
import { BasicButton } from "#src/components";
import { TableActionDownloadIcon, TableActionEditIcon, TableActionEyeIcon, TableActionTrashIcon } from "#src/icons";
import { FileProtectOutlined, MoreOutlined, PlusCircleOutlined, PrinterOutlined } from "@ant-design/icons";
import { Dropdown } from "antd";
import { memo } from "react";
import { buildContractEditPath } from "../../../shared/utils/contract-routes";
import { getContractPdfBlockReason } from "../../model/contract-list";

export interface ContractRowActionsCellProps {
	record: ContractListItemType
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
	onDelete: (record: ContractListItemType) => void
	t: TFunction<"translation", undefined>
}

export const ContractRowActionsCell = memo(({
	record,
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
	const items: NonNullable<MenuProps["items"]> = [];
	const pdfBlockReason = getContractPdfBlockReason(service, record.is_official);

	if (perms.canCreate) {
		const isSmsVendorRow = service === "sms/vendor";
		items.push({
			key: "create",
			label: t("contract.list.actions.createFromRow"),
			icon: <PlusCircleOutlined />,
			onClick: () => onNew({
				serviceId: record.service_id,
				companyId: isSmsVendorRow ? null : record.company_id,
				companyType: companyType || null,
				counterpartyType: isSmsVendorRow ? "gov_ops" : service === "sms/client" ? "partners" : null,
			}),
		});
	}

	if (perms.canUpdate) {
		items.push({
			key: "edit",
			label: t("contract.list.actions.edit"),
			icon: <TableActionEditIcon />,
			onClick: () => onEdit(buildContractEditPath({ contractId: record.id, service, serviceId: record.service_id, companyType })),
		});
	}

	if (perms.canView) {
		items.push(
			{
				key: "preview",
				label: t("contract.list.actions.preview"),
				icon: <TableActionEyeIcon />,
				onClick: () => onPreview(`/contracts/${record.id}/preview?service=${encodeURIComponent(service)}&serviceId=${record.service_id}&companyType=${encodeURIComponent(companyType)}`),
			},
			{
				key: "additional-info",
				label: t("contract.additionalInfo.panelTitle", "اطلاعات تکمیلی و تضمین‌ها"),
				icon: <FileProtectOutlined />,
				onClick: () => onAdditionalInfo(record),
			},
			{
				key: "pdf",
				label: pdfBlockReason ? t(`contract.list.pdfDisabled.${pdfBlockReason}`) : t("contract.list.actions.downloadPdf"),
				icon: <TableActionDownloadIcon />,
				disabled: pdfBlockReason !== null || isDownloadingPdf,
				onClick: () => onDownloadPdf(record),
			},
		);
	}

	if (perms.canSign) {
		items.push({
			key: "print",
			label: t("contract.list.actions.print"),
			icon: <PrinterOutlined />,
			onClick: () => onSignFlow(record),
		});
	}

	if (perms.canDelete) {
		if (items.length > 0) {
			items.push({ type: "divider", key: "delete-divider" });
		}
		items.push({
			key: "delete",
			danger: true,
			label: t("contract.edit.delete"),
			icon: <TableActionTrashIcon />,
			onClick: () => onDelete(record),
		});
	}

	if (items.length === 0) {
		return null;
	}

	return (
		<div className="flex items-center justify-center">
			<Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
				<BasicButton
					type="text"
					size="middle"
					title={t("common.action")}
					aria-label={t("common.action")}
					loading={isDownloadingPdf}
					icon={<MoreOutlined className="text-base" />}
				/>
			</Dropdown>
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
