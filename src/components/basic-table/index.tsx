import type { ParamsType, ProTableProps } from "@ant-design/pro-components";

import type { TablePaginationConfig } from "antd";
import type { CSSProperties, ReactNode } from "react";

import ContractFilterSearchIcon from "#src/assets/svg/header/contract-filter-search.svg?react";
import TableHeaderIcon from "#src/assets/svg/header/table.svg?react";
import { getMainScrollContainer, footerHeight as layoutFooterHeight } from "#src/layout/constants";

import { usePreferencesStore } from "#src/store";
import { cn, isObject, isUndefined } from "#src/utils";
import { DownOutlined, LoadingOutlined, UpOutlined } from "@ant-design/icons";
import { ProTable } from "@ant-design/pro-components";
import { ConfigProvider, Grid, theme } from "antd";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { BASIC_TABLE_ROOT_CLASS_NAME, MIN_ADAPTIVE_BODY_HEIGHT } from "./constants";
import { normalizeFixedColumns } from "./fixed-columns";
import { withSearchableSelects } from "./searchable-selects";
import { withServerSorting } from "./sort";
import { useStyles } from "./styles";

export interface BasicTableProps<D, U, V> extends ProTableProps<D, U, V> {
	/**
	 * @description ارتفاع ناحيه محتوا به صورت تطبيقي؛ اگر scroll.y تنظيم شود، تطبيقي انجام نمي شود
	 * @default false
	 */
	adaptive?: boolean | {
		/** فاصله جدول تا پايين صفحه، پيش فرض `16` */
		offsetBottom?: number
	}
	autoSearchDebounceTime?: number
	/** عنوان هدر فیلتر؛ در صورت عدم تعیین از headerTitle ساخته می‌شود */
	filterTitle?: string
	/** توضیح کوتاه هدر فیلتر */
	filterSubtitle?: string
	/** نمایش سربرگ فیلتر؛ برای جدول‌های بدون جستجو قابل غیرفعال‌سازی است */
	showFilterHeading?: boolean
	/** عنوان هدر جدول؛ در صورت عدم تعیین از headerTitle استفاده می‌شود */
	tableTitle?: ReactNode
	/** توضیح کوتاه هدر جدول */
	tableSubtitle?: ReactNode
	/** آیکن هدر جدول */
	tableIcon?: ReactNode
}

export function BasicTable<
	DataType extends Record<string, any>,
	Params extends ParamsType = ParamsType,
	ValueType = "text",
>(
	props: BasicTableProps<DataType, Params, ValueType>,
) {
	const classes = useStyles();
	const { token } = theme.useToken();
	const screens = Grid.useBreakpoint();
	const antdContext = useContext(ConfigProvider.ConfigContext);
	const configuredCardRadius = antdContext.theme?.components?.Card?.borderRadiusLG;
	const filterRadius = typeof configuredCardRadius === "number" ? configuredCardRadius : token.borderRadiusLG;
	const { t } = useTranslation();
	const { adaptive } = props;
	const filterTitle = props.filterTitle ?? (typeof props.headerTitle === "string" ? `جستجوی ${props.headerTitle}` : "جستجو");
	const filterSubtitle = props.filterSubtitle ?? "برای جستجو و فیلتر، معیارهای موردنظر را انتخاب کنید.";
	const showFilterHeading = props.showFilterHeading ?? true;
	const tableTitle = props.tableTitle ?? props.headerTitle ?? "لیست موارد";
	const tableSubtitle = props.tableSubtitle ?? "موارد ثبت‌شده را مشاهده و مدیریت کنید.";
	const tableIcon = useMemo(() => props.tableIcon ?? <TableHeaderIcon />, [props.tableIcon]);
	// A stable columns reference lets rc-table skip re-rendering every row when the page re-renders for unrelated reasons.
	const isRtl = antdContext.direction === "rtl";
	const hasRequest = !!props.request;
	const tableColumns = useMemo(
		() => withServerSorting(withSearchableSelects(normalizeFixedColumns(props.columns, isRtl)), hasRequest),
		[props.columns, isRtl, hasRequest],
	);
	const tableHeader = useMemo(() => (
		<div className="basic-table-toolbar-heading">
			<span className="basic-table-toolbar-heading__icon" aria-hidden="true">{tableIcon}</span>
			<span className="basic-table-toolbar-heading__copy">
				<span className="basic-table-toolbar-heading__title">{tableTitle}</span>
				<span className="basic-table-toolbar-heading__subtitle">{tableSubtitle}</span>
			</span>
		</div>
	), [tableIcon, tableTitle, tableSubtitle]);
	const [filterCollapsed, setFilterCollapsed] = useState(false);
	const autoSearchDebounceTime = Math.max(0, props.autoSearchDebounceTime ?? 0);
	const tableWrapperRef = useRef<HTMLDivElement>(null);
	const enableFooter = usePreferencesStore(state => state.enableFooter);
	const fixedFooter = usePreferencesStore(state => state.fixedFooter);
	const adaptiveEnabled = Boolean(adaptive);
	const adaptiveOffsetBottom = isObject(adaptive) ? (adaptive.offsetBottom ?? 16) : 16;
	/**
	 * @description چرا در جدول پويا scrollY را initial تنظيم مي کنيم
	 * @see https://gist.github.com/condorheroblog/557c18c61084a1296b716bcb1203315e
	 */
	const [scrollY, setScrollY] = useState<number | string | undefined>(adaptiveEnabled ? "initial" : undefined);
	const autoSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const getObjectRefCurrent = <T,>(ref: unknown): T | undefined => {
		if (!ref || typeof ref === "function" || typeof ref !== "object")
			return undefined;
		if (!("current" in ref))
			return undefined;
		return (ref as { current?: T | null }).current ?? undefined;
	};

	/**
	 * @description ارتفاع پابرگ ثابت
	 * اگر پابرگ فعال و ثابت باشد ارتفاع را برگردان، وگرنه 0
	 */
	const footerHeight = useMemo(() => {
		if (enableFooter && fixedFooter) {
			return layoutFooterHeight;
		}
		return 0;
	}, [enableFooter, fixedFooter]);

	const paginationProps = useMemo(() => {
		if (props.pagination === false) {
			return false as const;
		}

		return {
			position: ["bottomRight"],
			defaultPageSize: 10,
			showQuickJumper: true,
			showSizeChanger: true,
			showTotal: total => t("common.pagination", { total }),
			...props.pagination,
		} satisfies TablePaginationConfig;
	}, [props.pagination, t]);

	/**
	 * @description محاسبه ارتفاع صفحه بندي
	 * اگر pagination غيرفعال باشد 0 برمي گردد، وگرنه بر اساس اندازه ارتفاع را برمي گرداند
	 *
	 *
	 * نمي توان ارتفاع صفحه بندي را با DOM محاسبه کرد چون pagination يک زيرکامپوننت است
	 */
	const paginationHeight = useMemo(() => {
		if (paginationProps === false) {
			return 0;
		}
		if (paginationProps.size === "default") {
			// ارتفاع پيش فرض صفحه بندي 32px است
			return 32 + 16 + 16;
		}
		// ارتفاع صفحه بندي کوچک 24px است
		return 24 + 16 + 16;
	}, [paginationProps]);

	/**
	 * @description ارتفاع جدول به صورت تطبيقي
	 * اين يک hook است و منتظر اصلاح در antd
	 * @see https://github.com/ant-design/ant-design/issues/23974
	 */
	useEffect(() => {
		if (!adaptiveEnabled || !isUndefined(props.scroll?.y)) {
			// اگر adaptive غيرفعال باشد يا scroll.y تنظيم شده باشد، تطبيقي انجام نمي شود
			return;
		}

		const wrapper = tableWrapperRef.current;
		if (!wrapper) {
			return;
		}

		const updateAdaptiveHeight = () => {
			const currentWrapper = tableWrapperRef.current;
			if (!currentWrapper || !currentWrapper.isConnected) {
				return;
			}

			const tableWrapperRect = currentWrapper.getBoundingClientRect();
			// Skip hidden/detached KeepAlive containers (0x0) or tables below the viewport
			if (tableWrapperRect.height <= 0 || tableWrapperRect.top > window.innerHeight) {
				return;
			}

			const basicTable = currentWrapper.getElementsByClassName(BASIC_TABLE_ROOT_CLASS_NAME)[0];
			if (!basicTable) {
				return;
			}

			const tableBody = basicTable.querySelector("div.ant-table-body");
			if (!tableBody) {
				return;
			}

			const tableBodyRect = tableBody.getBoundingClientRect();
			const realOffsetBottom = adaptiveOffsetBottom + paginationHeight + footerHeight;

			// the layout content scrolls and the filter card sits above the body, so never collapse below a few readable rows
			const bodyHeight = Math.max(MIN_ADAPTIVE_BODY_HEIGHT, window.innerHeight - tableBodyRect.top - realOffsetBottom);
			const nextStyle = `overflow-y: auto;min-height: ${bodyHeight}px;max-height: ${bodyHeight}px;`;
			if (tableBody.getAttribute("style") !== nextStyle) {
				/**
				 * @fa scroll.y مقدار max-height را تنظيم مي کند، پس بايد height را دستي تنظيم کرد
				 * @en scroll.y sets the max-height, so we need to set the height manually
				 */
				tableBody.setAttribute("style", nextStyle);
			}
			// eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
			setScrollY(prev => (prev === bodyHeight ? prev : bodyHeight));
		};

		updateAdaptiveHeight();

		let rafId: number | null = null;
		const scheduleUpdate = () => {
			if (rafId !== null) {
				cancelAnimationFrame(rafId);
			}
			rafId = requestAnimationFrame(() => {
				rafId = null;
				updateAdaptiveHeight();
			});
		};

		const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleUpdate) : null;
		observer?.observe(wrapper);
		window.addEventListener("resize", scheduleUpdate);

		return () => {
			if (rafId !== null) {
				cancelAnimationFrame(rafId);
			}
			observer?.disconnect();
			window.removeEventListener("resize", scheduleUpdate);
		};
	}, [adaptiveEnabled, adaptiveOffsetBottom, paginationHeight, footerHeight, props.scroll?.y]);

	useEffect(() => {
		return () => {
			if (autoSearchTimerRef.current) {
				clearTimeout(autoSearchTimerRef.current);
				autoSearchTimerRef.current = null;
			}
		};
	}, []);

	const loadingProps = useMemo(() => {
		if (props.loading === false) {
			return false;
		}
		if (props.loading === true) {
			return true;
		}
		return {
			indicator: <LoadingOutlined spin />,
			...props.loading,
		};
	}, [props.loading]);

	const searchProps = useMemo(() => {
		if (props.search === false) {
			return false as const;
		}

		return {
			filterType: "query" as const,
			searchGutter: [16, 16] as [number, number],
			labelWidth: "auto" as const,
			span: 8,
			layout: "vertical" as const,
			defaultCollapsed: false,
			...props.search,
			// phones stack the filter fields one per row (a fixed span keeps 3 columns at any width)
			...(screens.md === false && { span: 24 }),
			collapsed: false,
			collapseRender: () => null,
		};
	}, [props.search, screens.md]);

	const formProps = useMemo(() => {
		const originalFormProps = props.form ?? {};
		if (props.search === false) {
			return originalFormProps;
		}

		return {
			...originalFormProps,
			onValuesChange: (changedValues: any, allValues: any) => {
				originalFormProps.onValuesChange?.(changedValues, allValues);

				if (autoSearchTimerRef.current) {
					clearTimeout(autoSearchTimerRef.current);
					autoSearchTimerRef.current = null;
				}

				autoSearchTimerRef.current = setTimeout(() => {
					const formInstance = getObjectRefCurrent<{ submit?: () => void }>(props.formRef);
					if (formInstance?.submit) {
						formInstance.submit();
						return;
					}

					const actionInstance = getObjectRefCurrent<{ reload?: () => void }>(props.actionRef);
					actionInstance?.reload?.();
				}, autoSearchDebounceTime);
			},
		};
	}, [props.form, props.search, props.formRef, props.actionRef, autoSearchDebounceTime]);

	const scrollProps = useMemo(() => ({
		y: scrollY,
		x: "max-content",
		...props.scroll,
	}), [scrollY, props.scroll]);

	const optionsProps = useMemo(() => ({
		fullScreen: true,
		...props.options,
	}), [props.options]);

	const expandableProps = useMemo(() => ({
		...props.expandable,
	}), [props.expandable]);

	const stickyProps = useMemo(() => {
		if (props.sticky === false) {
			return false;
		}
		if (props.sticky !== undefined) {
			return props.sticky;
		}
		if (!adaptiveEnabled && isUndefined(props.scroll?.y)) {
			return { getContainer: getMainScrollContainer };
		}
		return undefined;
	}, [props.sticky, adaptiveEnabled, props.scroll?.y]);

	const isStickyHeader = Boolean(stickyProps);

	return (
		<div
			className={cn("basic-table-shell h-full", filterCollapsed && "basic-table-shell--collapsed")}
			ref={tableWrapperRef}
			style={{
				"--basic-table-filter-title": JSON.stringify(filterTitle),
				"--basic-table-filter-subtitle": JSON.stringify(filterSubtitle),
				"--basic-table-filter-margin": `${token.marginLG}px`,
				"--basic-table-filter-padding": `${token.paddingLG}px`,
				"--basic-table-filter-padding-top": `${token.paddingLG + token.controlHeightLG + token.marginSM}px`,
				"--basic-table-filter-border": `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
				"--basic-table-filter-radius": `${filterRadius}px`,
				"--basic-table-filter-background": token.colorBgContainer,
				"--basic-table-filter-shadow": token.boxShadowTertiary,
				"--basic-table-filter-heading": token.colorTextHeading,
				"--basic-table-filter-secondary": token.colorTextTertiary,
				"--basic-table-filter-text": token.colorText,
				"--basic-table-filter-split": token.colorSplit,
				"--basic-table-filter-fill": token.colorFillSecondary,
				"--basic-table-filter-primary": token.colorPrimary,
				"--basic-table-filter-primary-bg": token.colorPrimaryBg,
				"--basic-table-filter-control-radius": `${token.borderRadius}px`,
				"--basic-table-filter-line-width": `${token.lineWidth}px`,
				"--basic-table-filter-dash-length": `${Math.max(token.sizeXS - token.lineWidthBold, 1)}px`,
				"--basic-table-filter-dash-gap": `${token.paddingXXS}px`,
				"--basic-table-filter-label-weight": token.fontWeightStrong,
				"--basic-table-border": `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
				"--basic-table-radius": `${filterRadius}px`,
				"--basic-table-background": token.colorBgContainer,
				"--basic-table-header-background": `color-mix(in srgb, ${token.colorBgContainer} 88%, ${token.colorPrimary} 12%)`,
				"--basic-table-header-color": token.colorTextHeading,
				"--basic-table-row-background": token.colorBgContainer,
				"--basic-table-row-hover": token.colorFillTertiary,
				"--basic-table-split": token.colorSplit,
				"--basic-table-toolbar-padding": `${token.paddingMD}px`,
				"--basic-table-toolbar-gap": `${token.marginMD}px`,
				"--basic-table-heading-icon-size": `${token.controlHeightLG + token.paddingSM}px`,
				"--basic-table-heading-icon-radius": `${token.borderRadiusLG}px`,
				"--basic-table-heading-icon-background": `color-mix(in srgb, ${token.colorPrimary} 22%, ${token.colorBgContainer})`,
				"--basic-table-heading-icon-color": token.colorInfo,
				"--basic-table-heading-color": token.colorTextHeading,
				"--basic-table-subtitle-color": token.colorTextTertiary,
				"--basic-table-table-radius": `${filterRadius}px`,
				"--basic-table-cell-padding-inline": `${token.paddingMD}px`,
				"--basic-table-cell-padding-block": `${token.paddingSM}px`,
			} as CSSProperties}
		>
			{showFilterHeading && (
				<div
					className="basic-table-filter-heading"
					role="button"
					tabIndex={0}
					aria-expanded={!filterCollapsed}
					onClick={() => setFilterCollapsed(current => !current)}
					onKeyDown={(event) => {
						if (event.key === "Enter" || event.key === " ") {
							event.preventDefault();
							setFilterCollapsed(current => !current);
						}
					}}
				>
					<span className="basic-table-filter-heading__icon"><ContractFilterSearchIcon /></span>
					<div className="basic-table-filter-heading__copy">
						<div className="basic-table-filter-heading__title">{filterTitle}</div>
						<div className="basic-table-filter-heading__subtitle">{filterSubtitle}</div>
					</div>
					<button
						type="button"
						className="basic-table-filter-toggle"
						aria-label={filterCollapsed ? "باز کردن فیلترها" : "بستن فیلترها"}
						aria-expanded={!filterCollapsed}
						onClick={(event) => {
							event.stopPropagation();
							setFilterCollapsed(current => !current);
						}}
					>
						{filterCollapsed ? <DownOutlined /> : <UpOutlined />}
					</button>
				</div>
			)}
			<ProTable
				cardBordered
				rowKey="id"
				dateFormatter="string"
				{...props}
				columns={tableColumns}
				headerTitle={tableHeader}
				options={optionsProps}
				rootClassName={cn(BASIC_TABLE_ROOT_CLASS_NAME, props.rootClassName)}
				className={cn(classes.basicTable, isStickyHeader && "sticky-header-table", props.className)}
				tableClassName={cn("basic-table-grid", props.tableClassName)}
				sticky={stickyProps}
				scroll={scrollProps}
				loading={loadingProps}
				pagination={paginationProps}
				search={searchProps}
				form={formProps}
				expandable={expandableProps}
			/>
		</div>
	);
}
