import type { ReactNode } from "react";

import { useEffect, useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	Legend,
	ReferenceLine,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";

import { fa } from "../model/format";
import { useChartTheme } from "./chart-theme";

interface TipPayload {
	name?: string | number
	value?: unknown
	color?: string
	payload?: unknown
}

interface TipRow {
	name: string
	color?: string
	value: string
}

interface TipBoxProps {
	active?: boolean
	payload?: TipPayload[]
	label?: string | number
	rows: (payload: TipPayload[]) => TipRow[]
}

function TipBox({ active, payload, label, rows }: TipBoxProps) {
	if (!active || !payload?.length)
		return null;
	return (
		<div className="px-3 py-2 rounded-[10px] bg-[var(--ds-surface)] border border-[var(--ds-border)] shadow-[var(--ds-shadow)] text-[12px] text-[var(--ds-text)]" dir="rtl">
			{label != null && <div className="font-semibold mb-1">{label}</div>}
			{rows(payload).map(r => (
				<div key={r.name} className="flex items-center gap-2">
					<span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
					<span className="text-[var(--ds-muted)]">{r.name}</span>
					<span className="font-semibold ms-auto ps-3">{r.value}</span>
				</div>
			))}
		</div>
	);
}

function legendFormatter(muted: string) {
	return (v: ReactNode) => <span style={{ color: muted, fontSize: 11.5, marginInline: 4 }}>{v}</span>;
}

export interface WaterfallItem {
	label: string
	value: number
	color: string
}

interface WaterfallDatum {
	name: string
	value: number
	raw: number
	color: string
}

export function WaterfallChart({ items }: { items: WaterfallItem[] }) {
	const T = useChartTheme();
	const data: WaterfallDatum[] = items.map(i => ({ name: i.label, value: Math.abs(i.value), raw: i.value, color: i.color }));
	return (
		<div style={{ height: 280 }} dir="ltr">
			<ResponsiveContainer width="100%" height="100%">
				<BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
					<CartesianGrid vertical={false} stroke={T.grid} />
					<XAxis dataKey="name" tickLine={false} axisLine={{ stroke: T.border }} tick={{ fill: T.muted, fontSize: 11 }} />
					<YAxis tickLine={false} axisLine={false} tick={{ fill: T.faint, fontSize: 11 }} tickFormatter={fa} width={42} />
					<Tooltip
						cursor={{ fill: T.surface2 }}
						content={p => (
							<TipBox
								{...p}
								rows={(pl) => {
									const datum = pl[0].payload as WaterfallDatum;
									return [{ name: "میلیارد ریال", color: datum.color, value: `${datum.raw < 0 ? "-" : "+"}${fa(Math.abs(datum.raw))}` }];
								}}
							/>
						)}
					/>
					<Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56} animationDuration={700}>
						{data.map(d => (
							<Cell key={d.name} fill={d.color} />
						))}
					</Bar>
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
}

export interface AgingRow {
	name: string
	values: number[]
}

const AGING_COLORS = ["#059669", "#f59e0b", "#f97316", "#dc2626"];

export function AgingChart({ rows, buckets }: { rows: AgingRow[], buckets: string[] }) {
	const T = useChartTheme();
	const data = rows.map(r => ({ name: r.name, ...Object.fromEntries(buckets.map((b, i) => [b, r.values[i]])) }));
	return (
		<div style={{ height: 280 }} dir="ltr">
			<ResponsiveContainer width="100%" height="100%">
				<BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
					<CartesianGrid vertical={false} stroke={T.grid} />
					<XAxis dataKey="name" tickLine={false} axisLine={{ stroke: T.border }} tick={{ fill: T.muted, fontSize: 11 }} />
					<YAxis tickLine={false} axisLine={false} tick={{ fill: T.faint, fontSize: 11 }} tickFormatter={fa} width={36} />
					<Tooltip
						cursor={{ fill: T.surface2 }}
						content={p => <TipBox {...p} rows={pl => pl.map(x => ({ name: String(x.name), color: x.color, value: `${fa(x.value)} میلیارد` }))} />}
					/>
					<Legend verticalAlign="bottom" iconType="circle" iconSize={8} formatter={legendFormatter(T.muted)} />
					{buckets.map((b, i) => (
						<Bar key={b} dataKey={b} stackId="a" fill={AGING_COLORS[i]} maxBarSize={56} radius={i === buckets.length - 1 ? [4, 4, 0, 0] : 0} animationDuration={700} />
					))}
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
}

export interface FlowRow {
	name: string
	income: number
	expense: number
}

export function IncomeExpenseChart({ rows }: { rows: FlowRow[] }) {
	const T = useChartTheme();
	const data = rows.map(r => ({ name: r.name, درآمد: r.income, هزینه: -r.expense }));
	return (
		<div style={{ height: 280 }} dir="ltr">
			<ResponsiveContainer width="100%" height="100%">
				<BarChart data={data} stackOffset="sign" margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
					<CartesianGrid vertical={false} stroke={T.grid} />
					<XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: T.muted, fontSize: 11 }} />
					<YAxis tickLine={false} axisLine={false} tick={{ fill: T.faint, fontSize: 11 }} tickFormatter={v => fa(Math.abs(v))} width={42} />
					<ReferenceLine y={0} stroke={T.border} />
					<Tooltip
						cursor={{ fill: T.surface2 }}
						content={p => <TipBox {...p} rows={pl => pl.map(x => ({ name: String(x.name), color: x.color, value: `${fa(Math.abs(Number(x.value)))} میلیارد ریال` }))} />}
					/>
					<Legend verticalAlign="bottom" iconType="circle" iconSize={8} formatter={legendFormatter(T.muted)} />
					<Bar dataKey="درآمد" stackId="s" fill="#0d7a96" fillOpacity={0.9} maxBarSize={56} radius={[5, 5, 0, 0]} animationDuration={700} />
					<Bar dataKey="هزینه" stackId="s" fill="#dc2626" fillOpacity={0.75} maxBarSize={56} radius={[0, 0, 5, 5]} animationDuration={700} />
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
}

// گیج نیم‌دایره (DSO / نرخ وصول)
export function SemiGauge({ percent, color, value, unit }: { percent: number, color: string, value: ReactNode, unit: string }) {
	const T = useChartTheme();
	const [p, setP] = useState(0);
	useEffect(() => {
		const t = setTimeout(() => setP(percent), 60);
		return () => clearTimeout(t);
	}, [percent]);
	const r = 62;
	const len = Math.PI * r;
	const path = `M ${74 - r} 74 A ${r} ${r} 0 0 1 ${74 + r} 74`;
	return (
		<div className="relative mx-auto w-[148px] h-[84px]">
			<svg viewBox="0 0 148 84" className="w-[148px] h-[84px]" aria-hidden>
				<path d={path} fill="none" stroke={T.track} strokeWidth={15} strokeLinecap="round" />
				<path
					d={path}
					fill="none"
					stroke={color}
					strokeWidth={15}
					strokeLinecap="round"
					strokeDasharray={len}
					strokeDashoffset={len * (1 - Math.min(100, Math.max(0, p)) / 100)}
					style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)" }}
				/>
			</svg>
			<div className="absolute inset-x-0 bottom-0 text-center leading-none">
				<span className="block text-[22px] font-extrabold" style={{ color }}>{value}</span>
				<span className="block text-[10px] text-[var(--ds-faint)] mt-0.5">{unit}</span>
			</div>
		</div>
	);
}
