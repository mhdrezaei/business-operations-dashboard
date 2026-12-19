import type { DomainPermissionAction } from "#src/api/user/types";
import type { CSSProperties, ReactNode } from "react";
import { formatCount } from "#src/features/dashboard/model/format";
import { homeDashboardQuery } from "#src/features/dashboard/queries/dashboard.queries";
import { pendingSignFlowsQuery } from "#src/features/home/queries/home.queries";
import { useAccess } from "#src/hooks";
import { useCardBorderColor } from "#src/shared/lib/use-card-border-color";
import {
	AuditOutlined,
	ClockCircleOutlined,
	FileTextOutlined,
	FileUnknownOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Card, Skeleton } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useHomeTones } from "./home-tones";
import "./home.css";

interface KpiCardProps {
	to: string
	/** The card links to a guarded route, so it is hidden without the same permission. */
	domain: string
	action?: DomainPermissionAction
	icon: ReactNode
	title: string
	hint: string
	value: number | undefined
	loading: boolean
	index: number
}

function KpiCard({ to, domain, action = "view", icon, title, hint, value, loading, index }: KpiCardProps) {
	const { primary } = useHomeTones();
	const borderColor = useCardBorderColor();
	const { hasDomainPermission } = useAccess();
	if (!hasDomainPermission(domain, action))
		return null;
	return (
		<Link to={to} className="block min-w-0 text-colorText">
			<Card
				hoverable
				className="home-surface-card home-enter h-full"
				classNames={{ body: "flex items-center gap-4 p-5" }}
				style={{
					"--home-delay": `${index * 60}ms`,
					"--home-border-base": borderColor,
					"--home-card-hover-border": `color-mix(in srgb, ${primary.color} 40%, ${borderColor})`,
					"--home-card-glow": `color-mix(in srgb, ${primary.color} 22%, transparent)`,
				} as CSSProperties}
			>
				<span
					className="home-icon-box grid place-items-center w-[50px] h-[50px] rounded-xl shrink-0 text-[24px]"
					style={{
						color: primary.color,
						background: primary.soft,
						border: `1px solid color-mix(in srgb, ${primary.color} 22%, transparent)`,
						boxShadow: `0 6px 14px -6px color-mix(in srgb, ${primary.color} 35%, transparent)`,
					}}
				>
					{icon}
				</span>
				<span className="flex flex-col gap-1 min-w-0">
					<span className="text-xs sm:text-sm text-colorTextSecondary truncate">{title}</span>
					{loading
						? <Skeleton.Input active size="small" className="!w-16 !min-w-0" />
						: <strong className="text-xl sm:text-2xl font-bold tabular-nums leading-tight">{formatCount(value)}</strong>}
					<span className="text-xs text-colorTextTertiary truncate">{hint}</span>
				</span>
			</Card>
		</Link>
	);
}

/** Counters of /home/dashboard/ plus the sign flows waiting for the user. */
export function HomeKpiStrip() {
	const { t } = useTranslation();
	const dashboardQ = useQuery(homeDashboardQuery(undefined));
	const signFlowsQ = useQuery(pendingSignFlowsQuery());
	const dashboard = dashboardQ.data;

	return (
		<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
			<KpiCard
				index={0}
				to="/contracts/sign-flows"
				domain="contracts"
				icon={<AuditOutlined />}
				title={t("home.kpi.signFlows.title")}
				hint={t("home.kpi.signFlows.hint")}
				value={signFlowsQ.data}
				loading={signFlowsQ.isPending}
			/>
			<KpiCard
				index={1}
				to="/performances/unregistered"
				domain="performances"
				icon={<FileUnknownOutlined />}
				title={t("home.kpi.unregistered.title")}
				hint={t("home.kpi.unregistered.hint")}
				value={dashboard?.unregistered_performances_count}
				loading={dashboardQ.isPending}
			/>
			<KpiCard
				index={2}
				to="/contracts/list"
				domain="contracts"
				icon={<FileTextOutlined />}
				title={t("home.kpi.activeContracts.title")}
				hint={t("home.kpi.activeContracts.hint")}
				value={dashboard?.active_contracts_count}
				loading={dashboardQ.isPending}
			/>
			<KpiCard
				index={3}
				to="/contracts/list"
				domain="contracts"
				icon={<ClockCircleOutlined />}
				title={t("home.kpi.expiring.title")}
				hint={t("home.kpi.expiring.hint")}
				value={dashboard?.expiring_contracts_next_3_months_count}
				loading={dashboardQ.isPending}
			/>
		</div>
	);
}
