import type { ReactNode } from "react";

import { useEffect, useRef, useState } from "react";

// تغییر ارتفاع محتوا (باز/بسته‌شدن ردیف‌ها، …) را نرم انیمیت می‌کند تا کارت و کارت‌های هم‌ردیفش نپرند.
function AutoHeight({ children }: { children: ReactNode }) {
	const innerRef = useRef<HTMLDivElement>(null);
	const [height, setHeight] = useState<number | null>(null);
	const [animating, setAnimating] = useState(false);
	const lastRef = useRef<number | null>(null);

	useEffect(() => {
		const el = innerRef.current;
		if (!el || typeof ResizeObserver === "undefined")
			return undefined;
		const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const ro = new ResizeObserver(() => {
			const h = el.offsetHeight;
			if (lastRef.current !== null && lastRef.current !== h && !reduce) {
				setAnimating(true);
				clearTimeout(timer);
				timer = setTimeout(() => setAnimating(false), 360);
			}
			lastRef.current = h;
			setHeight(h);
		});
		ro.observe(el);
		return () => {
			ro.disconnect();
			clearTimeout(timer);
		};
	}, []);

	return (
		<div
			style={{
				height: height === null ? undefined : height,
				transition: animating ? "height .32s cubic-bezier(.4,0,.2,1)" : undefined,
				overflow: animating ? "hidden" : undefined,
			}}
		>
			<div ref={innerRef} className="relative">
				{children}
			</div>
		</div>
	);
}

const CARD_TRANSITION = "border-color .2s ease, box-shadow .25s ease, transform .25s ease";

interface WidgetCardShellProps {
	icon: ReactNode
	title: string
	description?: string
	headerExtra?: ReactNode
	children: ReactNode
	/** Stretches the body to the height of the row (used by equal-height cards). */
	fill?: boolean
}

export function WidgetCardShell({ icon, title, description, headerExtra, children, fill = false }: WidgetCardShellProps) {
	return (
		<section
			className="flex flex-col gap-3.5 p-5 bg-[var(--ds-surface)] border border-[var(--ds-border)] rounded-[14px] shadow-[var(--ds-shadow)] hover:border-[rgba(91,120,253,.55)] hover:-translate-y-0.5"
			style={{ transition: CARD_TRANSITION }}
		>
			<div className="flex items-start gap-3">
				<div className="grid place-items-center w-[38px] h-[38px] rounded-[11px] bg-[var(--ds-accent-soft)] border border-[var(--ds-border)] shrink-0">
					{icon}
				</div>
				<div className="flex flex-col gap-0.5 flex-1 min-w-0">
					<h3 className="text-[15.5px] font-semibold">{title}</h3>
					{description && <p className="text-[12.5px] text-[var(--ds-muted)]">{description}</p>}
				</div>
				{headerExtra}
			</div>
			{fill
				? <div className="relative flex flex-col flex-1"><div className="flex flex-col gap-3.5 flex-1">{children}</div></div>
				: <AutoHeight><div className="flex flex-col gap-3.5">{children}</div></AutoHeight>}
		</section>
	);
}
