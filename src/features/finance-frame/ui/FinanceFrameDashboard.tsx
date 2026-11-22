import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { Dept, DeptId, ExpiringRow, FilterId, Project, Rag, ToneId } from "../model/finance-mock-data";
import {
	Activity,
	BadgeCheck,
	Banknote,
	CheckCircle2,
	ChevronLeft,
	CircleDollarSign,
	ClipboardCheck,
	Clock,
	FileText,
	HandCoins,
	Hourglass,
	Receipt,
	Scale,
	Settings2,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import {
	AGING,
	AGING_BUCKETS,
	DEPT_FLOW,
	DEPTS,
	EXPIRING,
	GAUGES_BY_DEPT,
	KPI_DATA,
	PIPE_DATA,
	PROJECTS,
	PROJECTS_TOTAL_ALL,
	WATERFALL_ALL,
} from "../model/finance-mock-data";
import { fa, numOf } from "../model/format";
import { AnimatedText } from "./AnimatedText";
import { AgingChart, IncomeExpenseChart, SemiGauge, WaterfallChart } from "./FinanceCharts";
import { WidgetCardShell } from "./WidgetCardShell";

// فیلتر معاونت: مقدار DSO/درصد هدف و چینش ستون‌ها دقیقاً مطابق فایل مرجع است.
const DEPT_BY_ID = Object.fromEntries(DEPTS.map(d => [d.id, d])) as Record<DeptId, Dept>;

const TONE: Record<ToneId, { text: string, dot: string, bar: string, bg: string }> = {
	accent: { text: "text-[var(--ds-link)]", dot: "bg-[var(--ds-accent)]", bar: "var(--ds-accent)", bg: "bg-[var(--ds-accent-soft)]" },
	g: { text: "text-[var(--ff-g-text)]", dot: "bg-[var(--ff-g-solid)]", bar: "#10b981", bg: "bg-[var(--ff-g-soft)]" },
	y: { text: "text-[var(--ff-y-text)]", dot: "bg-[var(--ff-y-solid)]", bar: "#f59e0b", bg: "bg-[var(--ff-y-soft)]" },
	r: { text: "text-[var(--ff-r-text)]", dot: "bg-[var(--ff-r-solid)]", bar: "#ef4444", bg: "bg-[var(--ff-r-soft)]" },
	p: { text: "text-[var(--ff-p-text)]", dot: "bg-[var(--ff-p-solid)]", bar: "#8b5cf6", bg: "bg-[var(--ff-p-soft)]" },
};

const RAG_TONE: Record<Rag, ToneId> = { g: "g", y: "y", r: "r", b: "accent" };
const EXPIRY_LABEL: Record<ExpiringRow["rag"], string> = { r: "بحرانی", y: "هشدار", g: "پایدار" };

interface KpiDef {
	label: string
	icon: LucideIcon
	tone: ToneId
	tag: string
	tagTone: ToneId
	sm?: boolean
}

const KPIS: KpiDef[] = [
	{ label: "تعداد قراردادهای فعال", icon: FileText, tone: "accent", tag: "قرارداد جاری", tagTone: "accent" },
	{ label: "ارزش کل قراردادهای فعال", icon: Banknote, tone: "accent", tag: "ریال", tagTone: "accent", sm: true },
	{ label: "نرخ تحویل به‌موقع", icon: CheckCircle2, tone: "g", tag: "از ۱۰۰٪ هدف", tagTone: "g" },
	{ label: "نرخ اجرای تعهدات", icon: ClipboardCheck, tone: "y", tag: "نیاز به پیگیری", tagTone: "y" },
	{ label: "فاکتورهای صادرشده", icon: Receipt, tone: "accent", tag: "فاکتور", tagTone: "accent" },
	{ label: "فاکتورهای در انتظار تأیید", icon: Hourglass, tone: "y", tag: "در صف تأیید", tagTone: "y" },
	{ label: "مانده کل حساب دریافتنی", icon: CircleDollarSign, tone: "r", tag: "ریال", tagTone: "r", sm: true },
	{ label: "مجموع وصول مطالبات", icon: HandCoins, tone: "g", tag: "ریال", tagTone: "g", sm: true },
	{ label: "اسناد تسویه‌نشده معلق", icon: Scale, tone: "p", tag: "در انتظار تأیید", tagTone: "r", sm: true },
];

interface PipeStep {
	title: string
	icon: LucideIcon
	grad: string
}

const PIPE_STEPS: PipeStep[] = [
	{ title: "قرارداد", icon: FileText, grad: "linear-gradient(160deg,#1e3a5f,#27496d)" },
	{ title: "ارائه خدمت", icon: Settings2, grad: "linear-gradient(160deg,#164e63,#1e6b82)" },
	{ title: "صدور فاکتور", icon: Receipt, grad: "linear-gradient(160deg,#0e4d7a,#1565a8)" },
	{ title: "تأیید فاکتور", icon: BadgeCheck, grad: "linear-gradient(160deg,#065f46,#0d9456)" },
	{ title: "حساب دریافتنی", icon: CircleDollarSign, grad: "linear-gradient(160deg,#4c1d95,#7c3aed)" },
	{ title: "وصول وجه", icon: HandCoins, grad: "linear-gradient(160deg,#92400e,#d97706)" },
	{ title: "ثبت سند بستانکار", icon: Scale, grad: "linear-gradient(160deg,#7f1d1d,#dc2626)" },
];

const TABLE_WRAP = "overflow-x-auto rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] ff-scroll";
const TABLE = "w-full text-[12px] border-collapse";
const THEAD_ROW = "bg-[var(--ds-surface2)] text-[var(--ds-muted)]";
const TH = "px-3.5 py-2.5 text-start text-[10.5px] font-bold whitespace-nowrap border-b-2 border-[var(--ds-border)]";
const TBODY_ROW = "group border-b border-[var(--ds-border-soft)] last:border-b-0 transition-colors hover:bg-[var(--ds-accent-soft)]";
const TD = "px-3.5 py-2.5 align-middle text-[var(--ds-text)]";

// ارتفاع هدر sticky با اسکرول تغییر می‌کند (padding انیمیشنی)؛ پایین واقعی آن را دنبال می‌کنیم
// تا نوار فیلتر دقیقاً به هدر بچسبد و هیچ فاصله‌ای بینشان نماند.
function useHeaderBottom(fallback = 64): number {
	const [bottom, setBottom] = useState(fallback);
	useEffect(() => {
		const header = document.querySelector("header");
		if (!header)
			return undefined;
		let raf = 0;
		const update = () => {
			raf = 0;
			setBottom(Math.max(0, Math.round(header.getBoundingClientRect().bottom)) - 1); // ۱px هم‌پوشانی با border هدر
		};
		const schedule = () => {
			if (!raf)
				raf = requestAnimationFrame(update);
		};
		update();
		const ro = new ResizeObserver(schedule);
		ro.observe(header);
		window.addEventListener("scroll", schedule, true);
		window.addEventListener("resize", schedule);
		return () => {
			ro.disconnect();
			window.removeEventListener("scroll", schedule, true);
			window.removeEventListener("resize", schedule);
			if (raf)
				cancelAnimationFrame(raf);
		};
	}, []);
	return bottom;
}

function pipeSubs(id: FilterId, v: string[]): [string, string][] {
	const kpi = KPI_DATA[id];
	const approval = Math.floor((numOf(v[3]) / numOf(v[2])) * 100);
	const all = id === "all";
	return [
		["قرارداد فعال", `ارزش: ${kpi[1]}`],
		["تحویل به‌موقع", `اجرای تعهد: ${kpi[3]}`],
		["فاکتور صادرشده", `${kpi[5]} در انتظار تأیید`],
		["فاکتور تأییدشده", `نسبت تأیید: ${fa(approval)}٪`],
		["مانده (میلیارد ریال)", all ? `DSO: ${fa(GAUGES_BY_DEPT.all.dso.value)} روز` : "حساب دریافتنی"],
		["وصولی (میلیارد ریال)", all ? `نرخ وصول: ${fa(GAUGES_BY_DEPT.all.collectionRate.value)}٪` : "وصول وجه"],
		["معلق (میلیارد ریال)", "در انتظار تأیید مالی"],
	];
}

function DeptPill({ id }: { id: DeptId }) {
	const d = DEPT_BY_ID[id];
	return (
		<span
			className="inline-flex items-center px-2.5 py-[3px] rounded-lg text-[10.5px] font-bold whitespace-nowrap"
			style={{ background: `${d.color}22`, color: `color-mix(in srgb, ${d.color} 65%, var(--ds-text))` }}
		>
			{d.short}
		</span>
	);
}

function RagPill({ rag, children }: { rag: Rag, children: ReactNode }) {
	const t = TONE[RAG_TONE[rag]];
	return (
		<span className={`inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-[10px] text-[10.5px] font-bold whitespace-nowrap ${t.bg} ${t.text}`}>
			<span className={`w-1.5 h-1.5 rounded-full ${t.dot}`} />
			{children}
		</span>
	);
}

function SectionLabel({ children }: { children: ReactNode }) {
	return (
		<div className="flex items-center gap-2.5">
			<span className="w-[3px] h-4 rounded-sm bg-gradient-to-b from-[var(--ds-accent)] to-[var(--ds-accent2)]" />
			<span className="text-[12px] font-bold text-[var(--ds-muted)]">{children}</span>
			<span className="flex-1 h-px bg-[var(--ds-border)]" />
		</div>
	);
}

function Pill({ tone = "accent", children }: { tone?: ToneId, children: ReactNode }) {
	const t = TONE[tone];
	return <span className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[10.5px] font-bold whitespace-nowrap shrink-0 ${t.bg} ${t.text}`}>{children}</span>;
}

function KpiCard({ def, value }: { def: KpiDef, value: string }) {
	const Icon = def.icon;
	const t = TONE[def.tone];
	const tag = TONE[def.tagTone];
	return (
		<div className="relative overflow-hidden p-3.5 pt-4 bg-[var(--ds-surface)] border border-[var(--ds-border)] rounded-[14px] shadow-[var(--ds-shadow)] hover:-translate-y-0.5 hover:border-[rgba(91,120,253,.55)] transition-all duration-200">
			<span className="absolute top-0 inset-x-0 h-[3px]" style={{ background: def.tone === "accent" ? "linear-gradient(90deg,var(--ds-accent),var(--ds-accent2))" : t.bar }} />
			<div className={`grid place-items-center w-8 h-8 rounded-[9px] mb-2.5 ${t.bg} ${t.text}`}>
				<Icon className="w-4 h-4" />
			</div>
			<div className="text-[11px] text-[var(--ds-muted)] leading-snug mb-1.5 min-h-[32px]">{def.label}</div>
			<div className={`font-extrabold leading-tight text-[var(--ds-text)] ${def.sm ? "text-[13.5px]" : "text-xl"}`}>
				<AnimatedText text={value} />
			</div>
			<div className={`inline-flex items-center gap-1 mt-1.5 text-[10px] font-semibold ${tag.text}`}>
				<span className={`w-[5px] h-[5px] rounded-full ${tag.dot}`} />
				{def.tag}
			</div>
		</div>
	);
}

interface ProjectTotal {
	revenue: number
	cost: number
	margin: number
}

export default function FinanceFrameDashboard() {
	const [dept, setDept] = useState<FilterId>("all");
	const all = dept === "all";

	const kpi = KPI_DATA[dept];
	const gauges = GAUGES_BY_DEPT[dept];
	const headerBottom = useHeaderBottom();
	const pipe = PIPE_DATA[dept];
	const subs = useMemo(() => pipeSubs(dept, pipe), [dept, pipe]);

	const visibleDepts = all ? DEPTS : DEPTS.filter(d => d.id === dept);

	const waterfall = useMemo(() => {
		const vals = dept === "all"
			? WATERFALL_ALL
			: [DEPT_FLOW[dept].income, numOf(pipe[5]), -numOf(pipe[4]), -numOf(pipe[6])];
		const colors = ["#0d7a96", "#059669", "#dc2626", "#7c3aed"];
		return ["فاکتور صادره", "وصول وجه", "مانده دریافتنی", "تسویه معلق"].map((label, i) => ({ label, value: vals[i], color: colors[i] }));
	}, [dept, pipe]);

	const agingRows = visibleDepts.map(d => ({ name: d.short, values: AGING[d.id] }));
	const flowRows = visibleDepts.map(d => ({ name: d.short, ...DEPT_FLOW[d.id] }));
	const expiring = EXPIRING.filter(r => all || r.dept === dept);
	const projects: Project[] = PROJECTS.filter(p => all || p.dept === dept);

	const total: ProjectTotal = useMemo(() => {
		if (all)
			return PROJECTS_TOTAL_ALL;
		const revenue = projects.reduce((a, p) => a + p.revenue, 0);
		const cost = projects.reduce((a, p) => a + p.cost, 0);
		return { revenue, cost, margin: Math.round(((revenue - cost) / cost) * 1000) / 10 };
	}, [all, projects]);
	const diff = total.revenue - total.cost;

	const marginText = (m: number) => `${m > 0 ? "+" : m < 0 ? "-" : ""}${Math.abs(m).toLocaleString("fa-IR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}٪`;

	return (
		<div className="flex flex-col gap-5 min-w-0">
			<SectionLabel>شاخص‌های کلان سازمانی</SectionLabel>
			<div className="grid grid-cols-2 min-[640px]:grid-cols-3 min-[1024px]:grid-cols-5 min-[1536px]:grid-cols-9 gap-2.5">
				{KPIS.map((def, i) => (
					<KpiCard key={def.label} def={def} value={kpi[i]} />
				))}
			</div>

			{/* فیلتر معاونت */}
			<div style={{ top: headerBottom }} className="sticky z-20 flex flex-wrap items-center gap-2 px-4 py-3 bg-[var(--ds-surface)] border border-[var(--ds-border)] rounded-[14px] shadow-[var(--ds-shadow)]">
				<span className="text-[12px] font-bold text-[var(--ds-muted)] whitespace-nowrap me-1">فیلتر بر اساس معاونت:</span>
				{[{ id: "all" as const, label: "همه معاونت‌ها", color: "#3b5bfd" }, null, ...DEPTS].map(d =>
					d === null
						? <span key="separator" className="w-px h-[22px] bg-[var(--ds-border)] mx-1" />
						: (
							<button
								key={d.id}
								type="button"
								onClick={() => setDept(d.id)}
								className={`px-4 py-1.5 rounded-full border text-[12px] whitespace-nowrap transition-all duration-200 ${
									dept === d.id
										? "ff-on-solid font-bold shadow-[0_3px_10px_rgba(0,0,0,.22)]"
										: "border-[var(--ds-border)] text-[var(--ds-muted)] hover:border-[var(--ds-border-hover)] hover:text-[var(--ds-text)] hover:bg-[var(--ds-surface2)]"
								}`}
								style={dept === d.id ? { background: d.color, borderColor: d.color } : undefined}
							>
								{d.label}
							</button>
						),
				)}
			</div>

			<SectionLabel>تحلیل جریان مالی</SectionLabel>
			<div className="grid grid-cols-1 min-[1280px]:grid-cols-[1fr_1fr_290px] gap-3.5">
				<WidgetCardShell icon={<Banknote className="w-[18px] h-[18px] text-[var(--ds-link)]" />} title="Waterfall — جریان نقدی چرخه مالی" description="از صدور فاکتور تا ثبت سند بستانکار (میلیارد ریال)" headerExtra={<Pill>جریان نقد</Pill>}>
					<WaterfallChart items={waterfall} />
				</WidgetCardShell>

				<WidgetCardShell icon={<Clock className="w-[18px] h-[18px] text-[var(--ds-link)]" />} title="Aging — توزیع زمانی مطالبات" description="بازه‌های زمانی سررسید (میلیارد ریال)" headerExtra={<Pill tone="r">۹۰+ روز: بحرانی</Pill>}>
					<AgingChart rows={agingRows} buckets={AGING_BUCKETS} />
				</WidgetCardShell>

				<WidgetCardShell icon={<Activity className="w-[18px] h-[18px] text-[var(--ds-link)]" />} title="شاخص‌های وصول" description={`DSO و نرخ وصول — ${all ? "کل معاونت‌ها" : DEPT_BY_ID[dept].label}`} fill>
					<div className="flex flex-col justify-around flex-1 gap-2">
						<div className="text-center">
							<SemiGauge percent={gauges.collectionRate.value} color="var(--ds-accent)" value={<AnimatedText text={`${fa(gauges.collectionRate.value)}٪`} />} unit="نرخ وصول" />
							<div className="mt-2 text-[12.5px] font-bold">نرخ وصول مطالبات</div>
							<div className="text-[10.5px] text-[var(--ds-faint)] mt-0.5">
								هدف:
								{fa(gauges.collectionRate.target)}
								٪ &nbsp;|&nbsp; فاصله تا هدف:
								{fa(gauges.collectionRate.target - gauges.collectionRate.value)}
								٪
							</div>
						</div>
						<div className="h-px bg-[var(--ds-border)] mx-4" />
						<div className="text-center">
							<SemiGauge percent={Math.min(100, (gauges.dso.value / (gauges.dso.target * 2)) * 100)} color="#f59e0b" value={<AnimatedText text={fa(gauges.dso.value)} />} unit="روز (DSO)" />
							<div className="mt-2 text-[12.5px] font-bold">شاخص DSO</div>
							<div className="text-[10.5px] text-[var(--ds-faint)] mt-0.5">
								هدف:
								{fa(gauges.dso.target)}
								{" "}
								روز &nbsp;|&nbsp;
								{gauges.dso.value >= gauges.dso.target ? `${fa(gauges.dso.value - gauges.dso.target)} روز اضافه` : `${fa(gauges.dso.target - gauges.dso.value)} روز بهتر از هدف`}
							</div>
						</div>
					</div>
				</WidgetCardShell>
			</div>

			<SectionLabel>چرخه مالی ۷ مرحله‌ای (Financial Pipeline)</SectionLabel>
			<WidgetCardShell icon={<Activity className="w-[18px] h-[18px] text-[var(--ds-link)]" />} title="پایش گلوگاه‌ها — از قرارداد تا ثبت سند بستانکار" description="وضعیت هر مرحله از چرخه مالی فریم" headerExtra={<Pill>۷ مرحله</Pill>}>
				<div className="grid grid-cols-2 md:grid-cols-4 min-[1280px]:grid-cols-7 gap-x-3 gap-y-4 pt-2">
					{PIPE_STEPS.map((s, i) => {
						const Icon = s.icon;
						return (
							<div key={s.title} className="relative">
								<div className="relative rounded-[10px] px-2 pt-3.5 pb-3 text-center ff-on-solid h-full" style={{ background: s.grad }}>
									<span className="ff-step-badge absolute -top-[9px] left-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full border-2 text-[9px] font-extrabold leading-[14px]">{fa(i + 1)}</span>
									<Icon className="w-5 h-5 mx-auto mb-1.5" />
									<div className="text-[11px] font-bold opacity-90 leading-tight">{s.title}</div>
									<div className="text-base font-black my-1.5 leading-none"><AnimatedText text={pipe[i]} /></div>
									<div className="text-[10px] opacity-75 leading-snug">
										{subs[i][0]}
										<br />
										{subs[i][1]}
									</div>
								</div>
								{i < PIPE_STEPS.length - 1 && <ChevronLeft className="hidden min-[1280px]:block absolute -left-[11px] top-7 w-4 h-4 text-[var(--ds-faint)] z-10" />}
							</div>
						);
					})}
				</div>
			</WidgetCardShell>

			<SectionLabel>تحلیل بدهکار/بستانکار و هشدارهای قراردادی</SectionLabel>
			<div className="grid grid-cols-1 min-[1280px]:grid-cols-2 gap-3.5">
				<WidgetCardShell icon={<Scale className="w-[18px] h-[18px] text-[var(--ds-link)]" />} title="مانده بدهکار/بستانکار به تفکیک معاونت" description="مقایسه درآمد و هزینه (میلیارد ریال)" headerExtra={<Pill>Stacked Bar</Pill>}>
					<IncomeExpenseChart rows={flowRows} />
				</WidgetCardShell>

				<WidgetCardShell icon={<Hourglass className="w-[18px] h-[18px] text-[var(--ds-link)]" />} title="قراردادهای در آستانه انقضا (RAG)" description="نیاز به اقدام فوری مدیریت" headerExtra={<Pill tone="r">نیاز به اقدام</Pill>}>
					<div className={`${TABLE_WRAP} max-h-[260px] overflow-y-auto`}>
						<table className={TABLE}>
							<thead>
								<tr className={THEAD_ROW}>
									{["عنوان قرارداد", "معاونت", "تاریخ پایان", "مانده روز", "وضعیت"].map(h => <th key={h} className={TH}>{h}</th>)}
								</tr>
							</thead>
							<tbody>
								{expiring.map((r, i) => {
									const t = TONE[RAG_TONE[r.rag]];
									return (
										<tr key={`${dept}-${r.title}`} className={`${TBODY_ROW} ff-fade-slide-up`} style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}>
											<td className={TD}>{r.title}</td>
											<td className={TD}><DeptPill id={r.dept} /></td>
											<td className={`${TD} whitespace-nowrap`}>{r.end}</td>
											<td className={`${TD} font-bold whitespace-nowrap ${t.text}`}>
												{fa(r.days)}
												{" "}
												روز
											</td>
											<td className={TD}><RagPill rag={r.rag}>{EXPIRY_LABEL[r.rag]}</RagPill></td>
										</tr>
									);
								})}
								{expiring.length === 0 && (
									<tr><td colSpan={5} className={`${TD} text-center text-[var(--ds-faint)]`}>قراردادی در آستانه انقضا نیست</td></tr>
								)}
							</tbody>
						</table>
					</div>
				</WidgetCardShell>
			</div>

			<SectionLabel>جزئیات بودجه پروژه‌ها به تفکیک معاونت و مجری</SectionLabel>
			<WidgetCardShell
				icon={<Banknote className="w-[18px] h-[18px] text-[var(--ds-link)]" />}
				title="جدول کامل عناوین، درآمد، هزینه، مجری و KPI"
				description="داده‌های فریم ۱۴۰۴ — مقادیر به ریال"
				headerExtra={(
					<Pill>
						{fa(projects.length)}
						{" "}
						پروژه فعال
					</Pill>
				)}
			>
				<div className={TABLE_WRAP}>
					<table className={`${TABLE} min-w-[980px]`}>
						<thead>
							<tr className={THEAD_ROW}>
								{["متقاضی", "عنوان پروژه", "مجری داخلی", "درآمد (ریال)", "هزینه (ریال)", "حاشیه سود", "استاندارد", "KPI کلیدی", "RAG"].map(h => <th key={h} className={TH}>{h}</th>)}
							</tr>
						</thead>
						<tbody>
							{projects.map((p, i) => {
								const k = p.kpi;
								return (
									<tr key={`${dept}-${p.dept}-${p.title}`} className={`${TBODY_ROW} ff-fade-slide-up`} style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}>
										<td className={TD}><DeptPill id={p.dept} /></td>
										<td className={TD}>{p.title}</td>
										<td className={TD}>{p.owner}</td>
										<td className={`${TD} whitespace-nowrap tabular-nums`}>{fa(p.revenue)}</td>
										<td className={`${TD} whitespace-nowrap tabular-nums`}>{fa(p.cost)}</td>
										<td className={`${TD} font-bold whitespace-nowrap ${p.margin < 0 ? TONE.r.text : TONE.g.text}`}>{marginText(p.margin)}</td>
										<td className={`${TD} text-[var(--ds-muted)]`}>{p.standard}</td>
										<td className={TD}>
											{k.bar != null
												? (
													<div className="flex items-center gap-2">
														<div className="w-14 h-1 rounded-sm bg-[var(--ds-border)] overflow-hidden shrink-0">
															<div className="h-full rounded-sm" style={{ width: `${k.bar}%`, background: TONE[k.tone ?? "accent"].bar }} />
														</div>
														<span className="whitespace-nowrap">{k.text}</span>
													</div>
												)
												: <span className="whitespace-nowrap">{k.text}</span>}
										</td>
										<td className={TD}><RagPill rag={p.rag}>{p.ragLabel}</RagPill></td>
									</tr>
								);
							})}
						</tbody>
						<tfoot>
							<tr className="bg-[var(--ds-surface2)] font-extrabold">
								<td colSpan={3} className={`${TD} border-t-2 border-[var(--ds-border)]`}>
									جمع کل (
									{fa(projects.length)}
									{" "}
									پروژه)
								</td>
								<td className={`${TD} border-t-2 border-[var(--ds-border)] whitespace-nowrap tabular-nums`}>{fa(total.revenue)}</td>
								<td className={`${TD} border-t-2 border-[var(--ds-border)] whitespace-nowrap tabular-nums`}>{fa(total.cost)}</td>
								<td className={`${TD} border-t-2 border-[var(--ds-border)] whitespace-nowrap ${total.margin < 0 ? TONE.r.text : TONE.g.text}`}>{marginText(total.margin)}</td>
								<td colSpan={3} className={`${TD} border-t-2 border-[var(--ds-border)]`}>
									{diff < 0 ? "کسری" : "مازاد"}
									{" "}
									{Math.abs(diff / 1e9).toLocaleString("fa-IR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
									{" "}
									میلیارد ریال
								</td>
							</tr>
						</tfoot>
					</table>
				</div>
			</WidgetCardShell>
		</div>
	);
}
