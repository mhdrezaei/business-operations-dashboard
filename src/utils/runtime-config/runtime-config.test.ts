import { afterEach, describe, expect, it, vi } from "vitest";
import { getApiBaseUrl } from "./index";

describe("getApiBaseUrl", () => {
	afterEach(() => {
		delete window.__APP_CONFIG__;
		vi.unstubAllEnvs();
	});

	it("prefers the runtime config over the build-time value", () => {
		vi.stubEnv("VITE_API_BASE_URL", "/api/v1/");
		window.__APP_CONFIG__ = { apiBaseUrl: " https://negah-dp-dev.karashab-co.ir/api/v1/ " };

		expect(getApiBaseUrl()).toBe("https://negah-dp-dev.karashab-co.ir/api/v1/");
	});

	it("falls back to the build-time value when the runtime config is empty or missing", () => {
		vi.stubEnv("VITE_API_BASE_URL", "/api/v1/");

		expect(getApiBaseUrl()).toBe("/api/v1/");

		window.__APP_CONFIG__ = { apiBaseUrl: "" };
		expect(getApiBaseUrl()).toBe("/api/v1/");
	});
});
