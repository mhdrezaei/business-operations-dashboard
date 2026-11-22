import DarkLogo from "#src/assets/svg/dark-logo";
import LightLogo from "#src/assets/svg/light-logo";

import { usePreferences } from "#src/hooks";
import { loginPath } from "#src/router/extra-info";
import { useAuthStore, useUserStore } from "#src/store";
import { Landmark, LogIn, Moon, Sun, User } from "lucide-react";
import { Link } from "react-router";

import FinanceFrameDashboard from "./FinanceFrameDashboard";
import "./finance-frame.css";

// صفحه عمومی است؛ هدر سبک خودش را دارد. نام کاربر فقط از استور خوانده می‌شود (بدون درخواست API).
function PublicHeader() {
	const { isDark, changeSiteTheme } = usePreferences();
	const isLogin = useAuthStore(state => Boolean(state.access));
	const firstName = useUserStore(state => state.first_name);
	const lastName = useUserStore(state => state.last_name);
	const username = useUserStore(state => state.username);
	const userName = [firstName, lastName].filter(Boolean).join(" ") || username;

	return (
		<header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-[var(--ds-border)] bg-[var(--ds-surface)] px-4 md:px-8 min-[1536px]:px-10">
			<Link to={import.meta.env.VITE_BASE_HOME_PATH} className="flex shrink-0 items-center" title="خانه" aria-label="خانه">
				{isDark
					? <DarkLogo width={120} height={28} />
					: <LightLogo width={120} height={28} />}
			</Link>
			<div className="flex items-center gap-2">
				<button
					type="button"
					onClick={() => changeSiteTheme(isDark ? "light" : "dark")}
					aria-label={isDark ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"}
					className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] text-[var(--ds-text)] transition-colors hover:bg-[var(--ds-surface2)]"
				>
					{isDark
						? <Moon className="h-[17px] w-[17px]" strokeWidth={1.75} />
						: <Sun className="h-[17px] w-[17px]" strokeWidth={1.75} />}
				</button>
				{isLogin
					? (
						<Link
							to={import.meta.env.VITE_BASE_HOME_PATH}
							className="flex h-10 items-center gap-2 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 text-sm text-[var(--ds-text)] transition-colors hover:bg-[var(--ds-surface2)]"
						>
							<User className="h-4 w-4" />
							<span className="max-w-[180px] truncate">{userName || "کاربر"}</span>
						</Link>
					)
					: (
						<Link
							to={loginPath}
							className="ff-on-solid flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium transition-opacity hover:opacity-90"
							style={{ background: "linear-gradient(135deg,var(--ds-accent),var(--ds-accent2))" }}
						>
							<LogIn className="h-4 w-4" />
							ورود به سامانه
						</Link>
					)}
			</div>
		</header>
	);
}

export default function FinanceFramePage() {
	return (
		<div dir="rtl" className="finance-frame min-h-screen bg-[var(--ds-bg)] text-[var(--ds-text)]">
			<PublicHeader />
			<div className="px-4 py-6 md:px-8 min-[1536px]:px-10">
				<main className="flex flex-col gap-6 min-w-0 ff-rise-in">
					<div className="flex items-center gap-3">
						<div
							className="ff-on-solid grid place-items-center w-[42px] h-[42px] rounded-xl shrink-0"
							style={{ background: "linear-gradient(135deg,var(--ds-accent),var(--ds-accent2))" }}
						>
							<Landmark className="w-5 h-5" />
						</div>
						<div className="flex-1">
							<h1 className="text-2xl font-semibold tracking-tight">داشبورد فریم مخابرات ۱۴۰۴</h1>
							<p className="text-[13.5px] text-[var(--ds-muted)]">
								نمای کلی معاونت‌ها، بودجه پروژه (درآمد/هزینه) و مجری داخلی — چرخه مالی کامل
							</p>
						</div>
					</div>

					<FinanceFrameDashboard />
				</main>
			</div>
		</div>
	);
}
