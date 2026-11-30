interface AppRuntimeConfig {
	apiBaseUrl?: string
}

declare global {
	interface Window {
		__APP_CONFIG__?: AppRuntimeConfig
	}
}

/**
 * API base URL resolved at runtime from `/config.js` (generated per environment when the
 * container starts), falling back to the build-time `VITE_API_BASE_URL`.
 * آدرس API در زمان اجرا از `/config.js` خوانده می شود و در نبود آن از مقدار زمان build استفاده می شود.
 */
export function getApiBaseUrl(): string {
	const runtimeValue = window.__APP_CONFIG__?.apiBaseUrl?.trim();
	return runtimeValue || String(import.meta.env.VITE_API_BASE_URL ?? "").trim();
}
