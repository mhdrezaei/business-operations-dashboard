import type { Locale } from "antd/es/locale";
import type { InitOptions } from "i18next";

import faIR from "antd/locale/fa_IR";
import i18next from "i18next";
import { initReactI18next } from "react-i18next";

import { getFaIrLang, loadDeDeLang, loadEnUsLang } from "./helper";

export * from "./t";

export type LanguageType = "de-DE" | "en-US" | "fa-IR";

export const ANT_DESIGN_LOCALE: Partial<Record<LanguageType, Locale>> = {
	"fa-IR": faIR,
};

export const i18nResources = {
	"fa-IR": {
		translation: getFaIrLang(),
	},
};

const localeLoadPromises: Partial<Record<LanguageType, Promise<void>>> = {};

export function ensureLocaleLoaded(locale: LanguageType): Promise<void> {
	if (locale === "fa-IR" || (i18next.hasResourceBundle(locale, "translation") && ANT_DESIGN_LOCALE[locale])) {
		return Promise.resolve();
	}

	if (!localeLoadPromises[locale]) {
		localeLoadPromises[locale] = (async () => {
			if (locale === "de-DE") {
				const [translation, antdLocale] = await Promise.all([
					loadDeDeLang(),
					import("antd/locale/de_DE"),
				]);
				ANT_DESIGN_LOCALE["de-DE"] = antdLocale.default;
				i18next.addResourceBundle("de-DE", "translation", translation, true, true);
			}
			else if (locale === "en-US") {
				const [translation, antdLocale] = await Promise.all([
					loadEnUsLang(),
					import("antd/locale/en_US"),
				]);
				ANT_DESIGN_LOCALE["en-US"] = antdLocale.default;
				i18next.addResourceBundle("en-US", "translation", translation, true, true);
			}
		})().catch((error) => {
			delete localeLoadPromises[locale];
			throw error;
		});
	}

	return localeLoadPromises[locale]!;
}

export const i18nInitOptions: InitOptions = {
	// اگر می‌خوای پیش‌فرض آلمانی باشد:
	lng: "fa-IR",
	// اگر می‌خوای پیش‌فرض انگلیسی باشد، این خط را "en-US" کن
	resources: i18nResources,
	saveMissing: import.meta.env.DEV,
	missingKeyHandler: async (languages, namespace, translationKey) => {
		if (import.meta.env.PROD)
			return;

		const currentLanguage = i18next.language;

		if (!["404"].includes(translationKey) && import.meta.env.DEV) {
			console.warn(
				`[i18n] Not found '${translationKey}' key in '${currentLanguage}' locale messages.`,
			);
		}
	},
};

export const i18n = i18next.use(initReactI18next);

export function setupI18n() {
	i18n.init(i18nInitOptions);

	i18next.on("languageChanged", (lng) => {
		document.documentElement.lang = lng;

		// RTL فقط برای فارسی
		if (lng === "fa-IR")
			document.documentElement.dir = "rtl";
		else document.documentElement.dir = "ltr";
	});
}
