/**
 * Generic language module mapping type, representing nestable object structure
 */
interface LanguageModule<T> {
	[key: string]: T | any
}

/**
 * Parameter type for language files, used to describe the collection of imported language files
 */
type LanguageFileMap = Record<string, LanguageModule<LanguageFileMap>>;

async function loadLanguageFiles(loaders: Record<string, () => Promise<LanguageFileMap>>) {
	const entries = await Promise.all(
		Object.entries(loaders).map(async ([key, load]) => [key, await load()] as const),
	);
	return organizeLanguageFiles(Object.fromEntries(entries));
}

export function loadDeDeLang() {
	const langFiles = import.meta.glob<LanguageFileMap>("./de-DE/**/*.json", {
		import: "default",
	});
	return loadLanguageFiles(langFiles);
}

export function loadEnUsLang() {
	const langFiles = import.meta.glob<LanguageFileMap>("./en-US/**/*.json", {
		import: "default",
	});
	return loadLanguageFiles(langFiles);
}

export function getFaIrLang() {
	const langFiles = import.meta.glob<LanguageFileMap>("./fa-IR/**/*.json", {
		import: "default",
		eager: true,
	});
	const result = organizeLanguageFiles(langFiles);
	return result;
}

export function organizeLanguageFiles(files: LanguageFileMap) {
	const result: LanguageModule<LanguageFileMap> = {};

	for (const key in files) {
		const data = files[key];
		const fileArr = key?.split("/");
		const fileName = fileArr[fileArr?.length - 1];
		if (!fileName)
			continue;
		const name = fileName.split(".json")[0];
		if (name)
			result[name] = data;
	}

	return result;
}
