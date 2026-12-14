import { BasicButton } from "#src/components/basic-button";
import { useTabsStore } from "#src/store";
import { cn } from "#src/utils";

import { FullscreenExitOutlined, FullscreenOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/shallow";

interface TabMaximizeProps {
	className?: string
}
/**
 * تغيير تب به حالت بيشينه / کمينه
 *
 * @returns کامپوننت دکمه بيشينه / کمينه تب
 */
export function TabMaximize({ className }: TabMaximizeProps) {
	const { t } = useTranslation();
	/**
	 * useShallow - it may cause infinite loops in zustand v5
	 * https://github.com/pmndrs/zustand/blob/v5.0.0/docs/migrations/migrating-to-v5.md#requiring-stable-selector-outputs
	 */
	const { isMaximize } = useTabsStore(useShallow(state => ({ isMaximize: state.isMaximize })));
	const { toggleMaximize } = useTabsStore(useShallow(state => ({ toggleMaximize: state.toggleMaximize })));

	/** تغيير بيشينه / کمينه */
	const onClick = () => {
		toggleMaximize(!isMaximize);
	};
	const label = t(isMaximize ? "preferences.tabbar.contextMenu.restoreMaximize" : "preferences.tabbar.contextMenu.maximize");

	return (
		<BasicButton
			className={cn(className)}
			type="text"
			size="middle"
			icon={isMaximize ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
			aria-label={label}
			title={label}
			onClick={onClick}
		/>
	);
}
