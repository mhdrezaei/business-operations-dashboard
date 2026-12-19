import { AntdApp } from "#src/components/antd-app";
import { JSSThemeProvider } from "#src/components/jss-theme-provider";
import { useLanguage, usePreferences, useScrollToHash } from "#src/hooks";
import { AppVersionMonitor } from "#src/layout/widgets/version-monitor";
import { ANT_DESIGN_LOCALE, ensureLocaleLoaded } from "#src/locales";
import { theme as antdTheme, ConfigProvider, Grid } from "antd";

import { JalaliLocaleListener } from "antd-jalali";
import dayjs from "dayjs";
import { Suspense, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { RouterProvider } from "react-router/dom";

import { router } from "./router";
import { getCustomAntdTheme } from "./styles/theme/antd/antd-theme";
import { BodyThemeSync } from "./utils/body-theme-sync";
import "dayjs/locale/de";
import "dayjs/locale/fa";
import "#src/shared/lib/dayjs-jalali";

export default function App() {
	const { i18n } = useTranslation();
	const { isRTL } = useLanguage();
	const screens = Grid.useBreakpoint();
	// touch targets must be at least 44px on phones; every control derives its height from these tokens
	const touchControlHeights = screens.md === false ? { controlHeight: 44, controlHeightSM: 44, controlHeightLG: 44 } : {};
	const {
		language,
		isDark,
		theme,
		themeColorPrimary,
		colorBlindMode,
		colorGrayMode,
		themeRadius,
		changeSiteTheme,

		enableCheckUpdates,
		checkUpdatesInterval,
		sideCollapsedWidth,
	} = usePreferences();

	useScrollToHash();

	/**
	 * ant design internationalization
	 * @link https://ant.design/docs/react/i18n
	 */
	const getAntdLocale = () => {
		return ANT_DESIGN_LOCALE[language] ?? ANT_DESIGN_LOCALE["fa-IR"];
	};

	/**
	 * day.js internationalization
	 * @link https://day.js.org/docs/en/installation/installation
	 */
	useEffect(() => {
		if (language === "en-US") {
			dayjs.locale("en");
		}
		else if (language === "de-DE") {
			dayjs.locale("de-DE");
		}
		else if (language === "fa-IR") {
			dayjs.locale("fa");
		}
	}, [language]);

	/**
	 * react-i18next internationalization
	 * @link https://www.i18next.com/overview/api#changelanguage
	 */
	useEffect(() => {
		let cancelled = false;
		ensureLocaleLoaded(language)
			.then(() => {
				if (!cancelled) {
					i18n.changeLanguage(language);
				}
			})
			.catch((error) => {
				console.error(`[i18n] Failed to load locale '${language}':`, error);
			});
		return () => {
			cancelled = true;
		};
	}, [language, i18n.changeLanguage]);

	/**
	 * Change theme when the system theme changes
	 */
	const setEmulateTheme = useCallback(
		// eslint-disable-next-line unused-imports/no-unused-vars
		(dark?: boolean) => {
			changeSiteTheme("auto");
		},
		[changeSiteTheme],
	);

	/**
	 * Watch system theme change
	 */
	useEffect(() => {
		if (theme === "auto") {
			// https://developer.chrome.com/docs/devtools/rendering/emulate-css/
			const darkModeMediaQuery = window.matchMedia(
				"(prefers-color-scheme: dark)",
			);

			function matchMode(e: MediaQueryListEvent) {
				setEmulateTheme(e.matches);
			}

			setEmulateTheme(darkModeMediaQuery.matches);
			darkModeMediaQuery.addEventListener("change", matchMode);
			return () => {
				darkModeMediaQuery.removeEventListener("change", matchMode);
			};
		}
	}, [theme, setEmulateTheme]);

	/**
	 * به روزرساني حالت رنگ صفحه (خاکستري، کوررنگي)
	 */
	const updateColorMode = () => {
		const dom = document.documentElement;
		const COLOR_BLIND = "color-blind-mode";
		const COLOR_GRAY = "gray-mode";
		colorBlindMode
			? dom.classList.add(COLOR_BLIND)
			: dom.classList.remove(COLOR_BLIND);
		colorGrayMode
			? dom.classList.add(COLOR_GRAY)
			: dom.classList.remove(COLOR_GRAY);
	};

	useEffect(() => {
		updateColorMode();
	}, [colorBlindMode, colorGrayMode]);

	// Get dynamic theme based on dark mode and RTL
	const dynamicTheme = getCustomAntdTheme(isDark, isRTL);

	return (
		<ConfigProvider
			input={{ autoComplete: "off" }}
			locale={getAntdLocale()}
			direction={isRTL ? "rtl" : "ltr"}
			theme={{
				cssVar: true,
				hashed: false,
				algorithm:
					isDark
						? antdTheme.darkAlgorithm
						: antdTheme.defaultAlgorithm,
				...dynamicTheme,
				token: {
					...dynamicTheme.token,
					borderRadius: themeRadius,
					colorPrimary: themeColorPrimary,
					...touchControlHeights,
				},
				components: {
					...dynamicTheme.components,
					Menu: {
						darkItemBg: "#141414",
						itemBg: "#fff",
						...dynamicTheme.components?.Menu,
						collapsedWidth: sideCollapsedWidth,
					},
				},
			}}
		>
			<JalaliLocaleListener />
			<BodyThemeSync />

			<AntdApp>
				<JSSThemeProvider>
					<Suspense fallback={null}>
						{enableCheckUpdates ? <AppVersionMonitor checkUpdatesInterval={checkUpdatesInterval} /> : null}
						<RouterProvider router={router} />
					</Suspense>
				</JSSThemeProvider>
			</AntdApp>
		</ConfigProvider>
	);
}
