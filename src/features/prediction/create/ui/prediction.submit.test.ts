import type { PredictionFormValues } from "../../shared/model/prediction.form.types";
import { fetchCompaniesByService } from "#src/api/common/common.api";
import i18next from "i18next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { predictionServiceRegistry } from "../../shared/services/registry";
import { submitPrediction } from "./prediction.submit";

vi.mock("#src/api/common/common.api", () => ({
	fetchCompaniesByService: vi.fn(),
}));

describe("submitPrediction", () => {
	const validBaseValues: PredictionFormValues = {
		recordId: null,
		serviceId: 10,
		serviceCode: "openapi",
		fiscalYear: 1404,
		note: "Sample note",
		serviceFields: {},
	};

	const sampleCompanies = [
		{ id: 1, name: "Company A" },
		{ id: 2, name: "Company B" },
	];

	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(fetchCompaniesByService).mockResolvedValue({
			results: sampleCompanies,
		} as any);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("validation of required base fields", () => {
		it("throws an error when serviceId is missing", async () => {
			await expect(
				submitPrediction({ ...validBaseValues, serviceId: null }),
			).rejects.toThrow(i18next.t("prediction.errors.baseFormIncomplete"));
		});

		it("throws an error when serviceCode is missing", async () => {
			await expect(
				submitPrediction({ ...validBaseValues, serviceCode: null }),
			).rejects.toThrow(i18next.t("prediction.errors.baseFormIncomplete"));
		});

		it("throws an error when fiscalYear is missing", async () => {
			await expect(
				submitPrediction({ ...validBaseValues, fiscalYear: null }),
			).rejects.toThrow(i18next.t("prediction.errors.baseFormIncomplete"));
		});
	});

	describe("handling unsupported service", () => {
		it("throws unsupported service error when serviceCode is not registered", async () => {
			await expect(
				submitPrediction({ ...validBaseValues, serviceCode: "unsupported-service" as any }),
			).rejects.toThrow(i18next.t("prediction.errors.unsupportedService"));
		});
	});

	describe("data fetching and operation routing", () => {
		it("fetches companies by serviceId, maps payload, and calls createRecord when recordId is null", async () => {
			const dummyPayload = { mapped: "create_payload" };
			const mockToPayload = vi
				.spyOn(predictionServiceRegistry.openapi!, "toPayload")
				.mockReturnValue(dummyPayload as any);
			const mockCreateRecord = vi
				.spyOn(predictionServiceRegistry.openapi!, "createRecord")
				.mockResolvedValue({ id: 100 } as any);

			const result = await submitPrediction(validBaseValues);

			expect(fetchCompaniesByService).toHaveBeenCalledWith(10);
			expect(mockToPayload).toHaveBeenCalledWith(validBaseValues, { companies: sampleCompanies });
			expect(mockCreateRecord).toHaveBeenCalledWith(dummyPayload);
			expect(result).toEqual({ id: 100 });
		});

		it("calls updateRecord with recordId when recordId is present", async () => {
			const dummyPayload = { mapped: "update_payload" };

			const mockUpdateRecord = vi
				.spyOn(predictionServiceRegistry.openapi!, "updateRecord")
				.mockResolvedValue({ id: 55, updated: true } as any);

			const result = await submitPrediction({
				...validBaseValues,
				recordId: 55,
			});

			expect(mockUpdateRecord).toHaveBeenCalledWith(55, dummyPayload);
			expect(result).toEqual({ id: 55, updated: true });
		});
	});

	describe("error handling, response cloning & logging", () => {
		it("clones JSON response body and logs details on API failure", async () => {
			const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => { });
			const errorResponseBody = { detail: "Invalid fiscal year" };

			const mockErrorResponse = {
				status: 400,
				clone: vi.fn().mockReturnValue({
					json: vi.fn().mockResolvedValue(errorResponseBody),
				}),
			};

			const apiError: any = new Error("Bad Request");
			apiError.response = mockErrorResponse;

			vi.spyOn(predictionServiceRegistry.openapi!, "createRecord").mockRejectedValue(apiError);

			await expect(submitPrediction(validBaseValues)).rejects.toThrow("Bad Request");

			expect(consoleErrorSpy).toHaveBeenCalledWith(
				"[prediction.submit] error",
				expect.objectContaining({
					operation: "create",
					serviceCode: "openapi",
					serviceId: 10,
					recordId: null,
					status: 400,
					responseBody: errorResponseBody,
					error: apiError,
				}),
			);

			consoleErrorSpy.mockRestore();
		});

		it("falls back to text response body when JSON parsing fails", async () => {
			const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => { });
			const textError = "<html>Internal Server Error</html>";

			const mockErrorResponse = {
				status: 500,
				clone: vi.fn().mockReturnValue({
					json: vi.fn().mockRejectedValue(new Error("Not JSON")),
					text: vi.fn().mockResolvedValue(textError),
				}),
			};

			const apiError: any = new Error("Server Error");
			apiError.response = mockErrorResponse;

			vi.spyOn(predictionServiceRegistry.openapi!, "updateRecord").mockRejectedValue(apiError);

			await expect(submitPrediction({ ...validBaseValues, recordId: 99 })).rejects.toThrow("Server Error");

			expect(consoleErrorSpy).toHaveBeenCalledWith(
				"[prediction.submit] error",
				expect.objectContaining({
					operation: "update",
					recordId: 99,
					status: 500,
					responseBody: textError,
				}),
			);

			consoleErrorSpy.mockRestore();
		});

		it("sets responseBody to null when error has no response", async () => {
			const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => { });
			const networkError = new Error("Network Disconnected");

			vi.spyOn(predictionServiceRegistry.openapi!, "createRecord").mockRejectedValue(networkError);

			await expect(submitPrediction(validBaseValues)).rejects.toThrow("Network Disconnected");

			expect(consoleErrorSpy).toHaveBeenCalledWith(
				"[prediction.submit] error",
				expect.objectContaining({
					operation: "create",
					status: null,
					responseBody: null,
					error: networkError,
				}),
			);

			consoleErrorSpy.mockRestore();
		});
	});
});
