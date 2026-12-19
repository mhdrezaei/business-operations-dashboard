import type { HomeTone } from "#src/features/home/model/home-cards";
import type { CSSProperties, ReactNode } from "react";
import { useCardBorderColor } from "#src/shared/lib/use-card-border-color";
import { Card } from "antd";

import { useHomeTones } from "./home-tones";
import "./home.css";

interface HomeCardProps {
	tone: HomeTone
	icon: ReactNode
	title: ReactNode
	description?: ReactNode
	/** Header content opposite the title block (counters, tags). */
	extra?: ReactNode
	animationDelay?: number
	children: ReactNode
}

/** Frame of every home card: tinted icon box, title and description, then the content. */
export function HomeCard({ tone, icon, title, description, extra, animationDelay = 0, children }: HomeCardProps) {
	const tones = useHomeTones();
	const borderColor = useCardBorderColor();
	const toneColors = tones[tone];

	return (
		<Card
			className="home-surface-card home-enter h-full min-w-0"
			classNames={{ body: "flex flex-col gap-5 p-5" }}
			style={{
				"--home-delay": `${animationDelay}ms`,
				"--home-border-base": borderColor,
				"--home-card-hover-border": `color-mix(in srgb, ${toneColors.color} 38%, ${borderColor})`,
				"--home-card-glow": `color-mix(in srgb, ${toneColors.color} 22%, transparent)`,
			} as CSSProperties}
		>
			<div className="flex items-center gap-4">
				<div
					className="home-icon-box grid place-items-center w-[50px] h-[50px] rounded-xl shrink-0 text-[26px]"
					style={{
						color: toneColors.color,
						background: toneColors.soft,
						border: `1px solid color-mix(in srgb, ${toneColors.color} 24%, transparent)`,
						boxShadow: `0 6px 16px -6px color-mix(in srgb, ${toneColors.color} 38%, transparent)`,
					}}
				>
					{icon}
				</div>
				<div className="flex flex-col gap-1 flex-1 min-w-0">
					<h3 className="m-0 text-base font-bold text-colorText">{title}</h3>
					{description && <p className="m-0 text-sm text-colorTextSecondary">{description}</p>}
				</div>
				{extra}
			</div>
			{children}
		</Card>
	);
}
