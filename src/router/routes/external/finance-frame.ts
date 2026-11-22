import type { AppRouteRecordRaw } from "#src/router/types";

import { lazy } from "react";

const FinanceFramePage = lazy(() => import("#src/features/finance-frame/ui/FinanceFramePage"));

// مسیر عمومی (بدون ورود و بدون درخواست کاربر)؛ همان آدرس فرانت قدیمی.
const routes: AppRouteRecordRaw[] = [
	{
		path: "/home/finance-frame",
		Component: FinanceFramePage,
		handle: {
			hideInMenu: true,
			title: "داشبورد فریم مخابرات ۱۴۰۴",
		},
	},
];

export default routes;
