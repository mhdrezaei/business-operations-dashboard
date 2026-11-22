import { useEffect, useState } from "react";

// SVG/Recharts cannot read CSS variables, so these are the hex pairs of the --ds-* tokens in finance-frame.css.
const CHART_THEME = {
	light: { grid: "#edf0f7", faint: "#8b93ad", muted: "#5a6482", border: "#e3e7f2", surface2: "#f5f7fd", track: "#e3e7f2" },
	dark: { grid: "#1d2438", faint: "#6d769a", muted: "#98a1c0", border: "#242c46", surface2: "#1a2136", track: "#242c46" },
};

export type ChartTheme = (typeof CHART_THEME)["light"];

/** Chart colors that follow the `.dark` class on <html>. */
export function useChartTheme(): ChartTheme {
	const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));
	useEffect(() => {
		const target = document.documentElement;
		const observer = new MutationObserver(() => setIsDark(target.classList.contains("dark")));
		observer.observe(target, { attributes: true, attributeFilter: ["class"] });
		return () => observer.disconnect();
	}, []);
	return isDark ? CHART_THEME.dark : CHART_THEME.light;
}
