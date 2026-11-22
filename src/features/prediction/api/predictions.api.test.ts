import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	createOpenApiPrediction,
	createPspPrediction,
	createShahkarPrediction,
	createSmsPrediction,
	createTrafficPrediction,
	deletePrediction,
	fetchOpenApiPredictionYears,
	fetchPspPredictionYears,
	fetchShahkarPredictionYears,
	fetchSmsPredictionYears,
	fetchTrafficPredictionYears,
	listOpenApiPredictions,
	listPspPredictions,
	listShahkarPredictions,
	listSmsPredictions,
	listTrafficPredictions,
	updateOpenApiPrediction,
	updatePspPrediction,
	updateShahkarPrediction,
	updateSmsPrediction,
	updateTrafficPrediction,
} from "./predictions.api";

const { mockJson, mockRequest } = vi.hoisted(() => {
	const mockJson = vi.fn();
	const mockRequest = {
		get: vi.fn(() => ({ json: mockJson })),
		post: vi.fn(() => ({ json: mockJson })),
		put: vi.fn(() => ({ json: mockJson })),
		delete: vi.fn(() => ({ json: mockJson })),
	};
	return { mockJson, mockRequest };
});

vi.mock("#src/utils/request", () => ({
	request: mockRequest,
}));

describe("predictions.api", () => {
	const EXPECTED_WRITE_OPTIONS = { timeout: 120_000, retry: 0 };

	beforeEach(() => {
		vi.clearAllMocks();
		mockJson.mockResolvedValue({ success: true });
	});

	describe("deletePrediction", () => {
		it("routes delete request to the exact endpoint for each of the 5 services with write options", async () => {
			await deletePrediction("openapi", 11);
			expect(mockRequest.delete).toHaveBeenCalledWith("predictions/openapi/years/11/", EXPECTED_WRITE_OPTIONS);

			await deletePrediction("psp", 22);
			expect(mockRequest.delete).toHaveBeenCalledWith("predictions/psp/years/22/", EXPECTED_WRITE_OPTIONS);

			await deletePrediction("shahkar", 33);
			expect(mockRequest.delete).toHaveBeenCalledWith("predictions/shahkar/years/33/", EXPECTED_WRITE_OPTIONS);

			await deletePrediction("sms", 44);
			expect(mockRequest.delete).toHaveBeenCalledWith("predictions/sms/years/44/", EXPECTED_WRITE_OPTIONS);

			await deletePrediction("traffic", 55);
			expect(mockRequest.delete).toHaveBeenCalledWith("predictions/traffic/years/55/", EXPECTED_WRITE_OPTIONS);
		});
	});

	describe("fetchPredictionYears per service", () => {
		it("fetches openapi years with service and page_size 100", async () => {
			await fetchOpenApiPredictionYears(3);
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/openapi/years/", {
				searchParams: { service: 3, page_size: 100 },
			});
		});

		it("fetches psp years with company_type and page_size 100", async () => {
			await fetchPspPredictionYears(4, "IPG");
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/psp/years/", {
				searchParams: { service: 4, company_type: "IPG", page_size: 100 },
			});
		});

		it("fetches shahkar years with service and page_size 100", async () => {
			await fetchShahkarPredictionYears(5);
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/shahkar/years/", {
				searchParams: { service: 5, page_size: 100 },
			});
		});

		it("fetches sms years with company_type and page_size 100", async () => {
			await fetchSmsPredictionYears(6, "CP");
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/sms/years/", {
				searchParams: { service: 6, company_type: "CP", page_size: 100 },
			});
		});

		it("fetches traffic years with company_type and page_size 100", async () => {
			await fetchTrafficPredictionYears(7, "COLLOCATION");
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/traffic/years/", {
				searchParams: { service: 7, company_type: "COLLOCATION", page_size: 100 },
			});
		});
	});

	describe("listPredictions (search params filtering)", () => {
		it("filters out null and empty string search params", async () => {
			await listOpenApiPredictions({
				service: 3,
				fiscal_year: 1404,
				ordering: "",
				company_type: undefined,
			});

			expect(mockRequest.get).toHaveBeenCalledWith("predictions/openapi/years/", {
				searchParams: {
					service: 3,
					fiscal_year: 1404,
				},
			});
		});

		it("calls respective list endpoints for all services", async () => {
			await listPspPredictions({ service: 4 });
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/psp/years/", { searchParams: { service: 4 } });

			await listShahkarPredictions({ service: 5 });
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/shahkar/years/", { searchParams: { service: 5 } });

			await listSmsPredictions({ service: 6 });
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/sms/years/", { searchParams: { service: 6 } });

			await listTrafficPredictions({ service: 7 });
			expect(mockRequest.get).toHaveBeenCalledWith("predictions/traffic/years/", { searchParams: { service: 7 } });
		});
	});

	describe("create & update predictions (with PREDICTION_WRITE_OPTIONS)", () => {
		const dummyPayload = { fiscal_year: 1404 } as any;

		it("creates and updates OpenAPI prediction with write options (120s timeout, retry 0)", async () => {
			await createOpenApiPrediction(dummyPayload);
			expect(mockRequest.post).toHaveBeenCalledWith("predictions/openapi/years/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});

			await updateOpenApiPrediction(10, dummyPayload);
			expect(mockRequest.put).toHaveBeenCalledWith("predictions/openapi/years/10/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});
		});

		it("creates and updates PSP prediction with write options", async () => {
			await createPspPrediction(dummyPayload);
			expect(mockRequest.post).toHaveBeenCalledWith("predictions/psp/years/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});

			await updatePspPrediction(20, dummyPayload);
			expect(mockRequest.put).toHaveBeenCalledWith("predictions/psp/years/20/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});
		});

		it("creates and updates Shahkar prediction with write options", async () => {
			await createShahkarPrediction(dummyPayload);
			expect(mockRequest.post).toHaveBeenCalledWith("predictions/shahkar/years/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});

			await updateShahkarPrediction(30, dummyPayload);
			expect(mockRequest.put).toHaveBeenCalledWith("predictions/shahkar/years/30/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});
		});

		it("creates and updates SMS prediction with write options", async () => {
			await createSmsPrediction(dummyPayload);
			expect(mockRequest.post).toHaveBeenCalledWith("predictions/sms/years/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});

			await updateSmsPrediction(40, dummyPayload);
			expect(mockRequest.put).toHaveBeenCalledWith("predictions/sms/years/40/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});
		});

		it("creates and updates Traffic prediction with write options", async () => {
			await createTrafficPrediction(dummyPayload);
			expect(mockRequest.post).toHaveBeenCalledWith("predictions/traffic/years/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});

			await updateTrafficPrediction(50, dummyPayload);
			expect(mockRequest.put).toHaveBeenCalledWith("predictions/traffic/years/50/", {
				json: dummyPayload,
				...EXPECTED_WRITE_OPTIONS,
			});
		});
	});
});
