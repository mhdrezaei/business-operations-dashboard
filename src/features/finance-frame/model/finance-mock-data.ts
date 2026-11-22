// داده‌ی ثابت «داشبورد فریم مخابرات ۱۴۰۴» — عیناً از فایل مرجع (frontend/src/features/financeFrame/mockFinanceData.js).

export type DeptId = "tech" | "home" | "corp" | "region" | "fin";
export type FilterId = "all" | DeptId;
export type Rag = "g" | "y" | "r" | "b";
export type ToneId = "accent" | "g" | "y" | "r" | "p";

export interface Dept {
	id: DeptId
	label: string
	short: string
	color: string
}

export const DEPTS: Dept[] = [
	{ id: "tech", label: "معاونت فناوری", short: "فناوری", color: "#2563eb" },
	{ id: "home", label: "تجاری خانگی", short: "تجاری خانگی", color: "#059669" },
	{ id: "corp", label: "تجاری سازمانی", short: "تجاری سازمانی", color: "#7c3aed" },
	{ id: "region", label: "مناطق", short: "مناطق", color: "#c2410c" },
	{ id: "fin", label: "مالی", short: "مالی", color: "#be185d" },
];

// ترتیب: قراردادهای فعال، ارزش قراردادها، تحویل به‌موقع، اجرای تعهدات، فاکتور صادرشده،
// فاکتور در انتظار تأیید، مانده دریافتنی، وصول، اسناد معلق
export const KPI_DATA: Record<FilterId, string[]> = {
	all: ["۳۵", "۱۴۴.۴ میلیارد", "۶۰٪", "۴۵٪", "۷۶", "۳۳", "۲۴۸.۳ میلیارد", "۶۲۹.۷ میلیارد", "۵۸۹.۶ میلیارد"],
	tech: ["۱۰", "۵۳۰ میلیارد", "۸۲٪", "۵۵٪", "۲۲", "۱۰", "۸۵ میلیارد", "۲۱۰ میلیارد", "۱۸۰ میلیارد"],
	home: ["۸", "۵۴۳ میلیارد", "۷۵٪", "۵۰٪", "۱۸", "۷", "۶۵ میلیارد", "۱۸۵ میلیارد", "۱۴۵ میلیارد"],
	corp: ["۶", "۲۶۲ میلیارد", "۴۵٪", "۳۵٪", "۱۵", "۸", "۵۵ میلیارد", "۱۱۰ میلیارد", "۱۲۰ میلیارد"],
	region: ["۴", "۱۲۷ میلیارد", "۴۰٪", "۳۰٪", "۱۰", "۵", "۲۸ میلیارد", "۶۵ میلیارد", "۸۰ میلیارد"],
	fin: ["۷", "۳۱۰ میلیارد", "۶۵٪", "۵۵٪", "۱۱", "۳", "۱۵ میلیارد", "۵۹.۷ میلیارد", "۶۴.۶ میلیارد"],
};

// ترتیب: قرارداد، ارائه خدمت، صدور فاکتور، تأیید فاکتور، حساب دریافتنی، وصول، سند بستانکار
export const PIPE_DATA: Record<FilterId, string[]> = {
	all: ["۳۵", "۶۰٪", "۷۶", "۴۳", "۲۴۸", "۶۳۰", "۵۹۰"],
	tech: ["۱۰", "۸۲٪", "۲۲", "۱۵", "۸۵", "۲۱۰", "۱۸۰"],
	home: ["۸", "۷۵٪", "۱۸", "۱۲", "۶۵", "۱۸۵", "۱۴۵"],
	corp: ["۶", "۴۵٪", "۱۵", "۹", "۵۵", "۱۱۰", "۱۲۰"],
	region: ["۴", "۴۰٪", "۱۰", "۵", "۲۸", "۶۵", "۸۰"],
	fin: ["۷", "۶۵٪", "۱۱", "۲", "۱۵", "۵۹", "۶۵"],
};

// Waterfall کل: فاکتور صادره، وصول، مانده دریافتنی، تسویه معلق (میلیارد ریال)
export const WATERFALL_ALL = [1771, 630, -248, -590];

// درآمد/هزینه به تفکیک معاونت (میلیارد ریال)
export const DEPT_FLOW: Record<DeptId, { income: number, expense: number }> = {
	tech: { income: 530, expense: 469 },
	home: { income: 543, expense: 571 },
	corp: { income: 262, expense: 305 },
	region: { income: 127, expense: 190 },
	fin: { income: 310, expense: 258 },
};

// Aging به تفکیک معاونت (میلیارد ریال)
export const AGING: Record<DeptId, number[]> = {
	tech: [28, 18, 12, 8],
	home: [35, 22, 14, 9],
	corp: [22, 14, 9, 6],
	region: [18, 12, 8, 7],
	fin: [17, 14, 12, 6],
};
export const AGING_BUCKETS = ["۰–۳۰ روز", "۳۱–۶۰ روز", "۶۱–۹۰ روز", "+۹۰ روز"];

export interface Gauge {
	value: number
	target: number
}

export interface GaugePair {
	collectionRate: Gauge
	dso: Gauge
}

export const GAUGES: GaugePair = {
	collectionRate: { value: 78, target: 85 },
	dso: { value: 48, target: 40 },
};

// شاخص‌های وصول به تفکیک معاونت (داده‌ی نمونه — تا اتصال به API واقعی)
export const GAUGES_BY_DEPT: Record<FilterId, GaugePair> = {
	all: GAUGES,
	tech: { collectionRate: { value: 83, target: 85 }, dso: { value: 38, target: 40 } },
	home: { collectionRate: { value: 74, target: 85 }, dso: { value: 52, target: 40 } },
	corp: { collectionRate: { value: 67, target: 85 }, dso: { value: 61, target: 40 } },
	region: { collectionRate: { value: 70, target: 85 }, dso: { value: 57, target: 40 } },
	fin: { collectionRate: { value: 81, target: 85 }, dso: { value: 44, target: 40 } },
};

export interface ExpiringRow {
	title: string
	dept: DeptId
	end: string
	days: number
	rag: Exclude<Rag, "b">
}

export const EXPIRING: ExpiringRow[] = [
	{ title: "پشتیبانی سامانه‌های فروش", dept: "home", end: "۱۴۰۵/۰۴/۱۰", days: 15, rag: "r" },
	{ title: "لایسنس امنیت شبکه", dept: "tech", end: "۱۴۰۵/۰۴/۲۰", days: 25, rag: "r" },
	{ title: "پشتیبانی دیتاسنتر لایه ۳", dept: "region", end: "۱۴۰۵/۰۵/۰۱", days: 45, rag: "y" },
	{ title: "MRR سازمانی تجاری", dept: "corp", end: "۱۴۰۵/۰۵/۱۵", days: 59, rag: "y" },
	{ title: "زیرساخت FTTX شمال", dept: "home", end: "۱۴۰۵/۰۶/۳۰", days: 105, rag: "g" },
	{ title: "صدور صورتحساب یکپارچه", dept: "fin", end: "۱۴۰۵/۰۷/۰۱", days: 107, rag: "g" },
];

export interface ProjectKpi {
	bar?: number
	tone?: ToneId
	text: string
}

export interface Project {
	dept: DeptId
	title: string
	owner: string
	revenue: number
	cost: number
	margin: number
	standard: string
	kpi: ProjectKpi
	rag: Rag
	ragLabel: string
}

// rag: g سبز، y زرد، r قرمز، b آبی — kpi: { bar: درصد, tone, text } یا فقط text
export const PROJECTS: Project[] = [
	{ dept: "tech", title: "تیم توسعه", owner: "مدیر توسعه نرم‌افزار", revenue: 146557630741, cost: 191701306317, margin: -23.5, standard: "ITIL-Change", kpi: { bar: 82, tone: "accent", text: "Sprint ۸۲٪" }, rag: "y", ragLabel: "هشدار" },
	{ dept: "tech", title: "تیم پشتیبانی", owner: "مدیر پشتیبانی و عملیات", revenue: 120583689676, cost: 245830117146, margin: -50.8, standard: "ITIL-Incident", kpi: { bar: 55, tone: "r", text: "MTTR: ۲.۴h" }, rag: "r", ragLabel: "بحرانی" },
	{ dept: "tech", title: "تیم امنیت", owner: "مدیر امنیت", revenue: 143390415821, cost: 27921900000, margin: 80.5, standard: "ITIL-Security", kpi: { bar: 90, tone: "g", text: "MTTD: ۱۵ دق" }, rag: "g", ragLabel: "مطلوب" },
	{ dept: "tech", title: "توسعه زیرساخت", owner: "مدیر زیرساخت", revenue: 119655642761, cost: 3543750000, margin: 97.0, standard: "—", kpi: { bar: 70, tone: "accent", text: "Milestone ۷۰٪" }, rag: "b", ragLabel: "پایدار" },
	{ dept: "home", title: "مدیریت سامانه", owner: "—", revenue: 130408891130, cost: 136238435439, margin: -4.3, standard: "eTOM", kpi: { bar: 99, tone: "g", text: "Uptime ۹۹.۹٪" }, rag: "g", ragLabel: "مطلوب" },
	{ dept: "home", title: "شبکه فروش", owner: "مدیر شبکه فروش", revenue: 138543977020, cost: 136894692883, margin: 1.2, standard: "—", kpi: { text: "ARPU: ۱.۲M ریال" }, rag: "b", ragLabel: "پایدار" },
	{ dept: "home", title: "توسعه زیرساخت FTTX", owner: "مدیر توسعه FTTX", revenue: 142791060788, cost: 191321095915, margin: -25.4, standard: "FTTX", kpi: { bar: 45, tone: "y", text: "پورت ۴۵٪" }, rag: "y", ragLabel: "تأخیر" },
	{ dept: "home", title: "پریمیوم", owner: "مدیر پریمیوم", revenue: 130745812332, cost: 106178035026, margin: 18.8, standard: "—", kpi: { text: "Upsell: ۱۲٪" }, rag: "g", ragLabel: "مطلوب" },
	{ dept: "corp", title: "مدیریت سامانه", owner: "مدیر سامانه سازمانی", revenue: 156816239187, cost: 162778911306, margin: -3.6, standard: "—", kpi: { text: "راه‌اندازی: ۳ روز" }, rag: "y", ragLabel: "هشدار" },
	{ dept: "corp", title: "ترافیک", owner: "مدیر ترافیک و پهنای باند", revenue: 104825425146, cost: 142016640342, margin: -26.2, standard: "—", kpi: { text: "MRR: ۸۵ میلیارد" }, rag: "r", ragLabel: "بحرانی" },
	{ dept: "region", title: "مرکز داده", owner: "مدیر مرکز داده", revenue: 126899783934, cost: 190123726137, margin: -33.2, standard: "—", kpi: { text: "Rack: ۷۸٪" }, rag: "r", ragLabel: "پرهزینه" },
	{ dept: "fin", title: "صدور صورتحساب", owner: "مدیر صدور صورتحساب", revenue: 169628129027, cost: 152686675644, margin: 10.0, standard: "—", kpi: { text: "دقت: ۹۹.۹٪" }, rag: "g", ragLabel: "مطلوب" },
	{ dept: "fin", title: "پیامک", owner: "مدیر خدمات پیامک", revenue: 140610124536, cost: 104903802441, margin: 25.4, standard: "—", kpi: { text: "تحویل: ۹۹.۵٪" }, rag: "g", ragLabel: "مطلوب" },
];

// جمع کل همه‌ی پروژه‌ها عیناً از فایل مرجع
export const PROJECTS_TOTAL_ALL = { revenue: 1771456822099, cost: 1792139088596, margin: -1.1 };
