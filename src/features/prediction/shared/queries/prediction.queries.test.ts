import { describe, expect, it, vi } from "vitest";
import {
	openApiPredictionYearsQuery,
	predictionCompaniesByServiceQuery,
	pspPredictionYearsQuery,
	servicesQuery,
	shahkarPredictionYearsQuery,
	smsPredictionYearsQuery,
	trafficPredictionYearsQuery,
} from "./prediction.queries";

vi.mock("#src/api/common/common.api", () => ({
	fetchServices: vi.fn().mockResolvedValue({ results: [] }),
	fetchCompaniesByService: vi.fn().mockResolvedValue({ results: [] }),
}));

vi.mock("../../api/predictions.api", () => ({
	fetchOpenApiPredictionYears: vi.fn().mockResolvedValue({ results: [] }),
	fetchPspPredictionYears: vi.fn().mockResolvedValue({ results: [] }),
	fetchShahkarPredictionYears: vi.fn().mockResolvedValue({ results: [] }),
	fetchSmsPredictionYears: vi.fn().mockResolvedValue({ results: [] }),
	fetchTrafficPredictionYears: vi.fn().mockResolvedValue({ results: [] }),
}));

describe("prediction.queries", () => {
	describe("servicesQuery", () => {
		it("configures queryKey and staleTime for services", () => {
			const options = servicesQuery();
			expect(options.queryKey).toEqual(["common", "services"]);
			expect(options.staleTime).toBe(5 * 60 * 1000);
		});
	});

	describe("predictionCompaniesByServiceQuery", () => {
		it("enables query only when serviceId is truthy", () => {
			expect(predictionCompaniesByServiceQuery(null).enabled).toBe(false);
			expect(predictionCompaniesByServiceQuery(undefined).enabled).toBe(false);
			expect(predictionCompaniesByServiceQuery(0).enabled).toBe(false);
			expect(predictionCompaniesByServiceQuery(10).enabled).toBe(true);
		});

		it("constructs correct queryKey with serviceId", () => {
			const options = predictionCompaniesByServiceQuery(10);
			expect(options.queryKey).toEqual(["common", "companies", "predictions", { serviceId: 10 }]);
			expect(options.staleTime).toBe(2 * 60 * 1000);
		});
	});

	describe("openApiPredictionYearsQuery", () => {
		it("enforces enabled conditions (serviceId and enabled flag)", () => {
			expect(openApiPredictionYearsQuery(null).enabled).toBe(false);
			expect(openApiPredictionYearsQuery(5, false).enabled).toBe(false);
			expect(openApiPredictionYearsQuery(5, true).enabled).toBe(true);
		});

		it("constructs correct queryKey", () => {
			const options = openApiPredictionYearsQuery(5);
			expect(options.queryKey).toEqual(["predictions", "openapi", "years", { serviceId: 5 }]);
			expect(options.staleTime).toBe(30 * 1000);
		});
	});

	describe("pspPredictionYearsQuery", () => {
		it("enforces enabled conditions and handles companyType in queryKey", () => {
			expect(pspPredictionYearsQuery(null, "IPG").enabled).toBe(false);
			expect(pspPredictionYearsQuery(7, "IPG", false).enabled).toBe(false);
			expect(pspPredictionYearsQuery(7, "IPG", true).enabled).toBe(true);

			const options = pspPredictionYearsQuery(7, "IPG");
			expect(options.queryKey).toEqual(["predictions", "psp", "years", { serviceId: 7, companyType: "IPG" }]);

			const optionsNoCompany = pspPredictionYearsQuery(7, null);
			expect(optionsNoCompany.queryKey).toEqual(["predictions", "psp", "years", { serviceId: 7, companyType: null }]);
		});
	});

	describe("shahkarPredictionYearsQuery", () => {
		it("enforces enabled conditions and queryKey", () => {
			expect(shahkarPredictionYearsQuery(null).enabled).toBe(false);
			expect(shahkarPredictionYearsQuery(8, false).enabled).toBe(false);
			expect(shahkarPredictionYearsQuery(8, true).enabled).toBe(true);

			const options = shahkarPredictionYearsQuery(8);
			expect(options.queryKey).toEqual(["predictions", "shahkar", "years", { serviceId: 8 }]);
		});
	});

	describe("smsPredictionYearsQuery", () => {
		it("enforces enabled conditions and queryKey with companyType", () => {
			expect(smsPredictionYearsQuery(null, "CP").enabled).toBe(false);
			expect(smsPredictionYearsQuery(9, "CP", false).enabled).toBe(false);
			expect(smsPredictionYearsQuery(9, "CP", true).enabled).toBe(true);

			const options = smsPredictionYearsQuery(9, "CP");
			expect(options.queryKey).toEqual(["predictions", "sms", "years", { serviceId: 9, companyType: "CP" }]);
		});
	});

	describe("trafficPredictionYearsQuery", () => {
		it("enforces enabled conditions and queryKey with companyType", () => {
			expect(trafficPredictionYearsQuery(null, "COLLOCATION").enabled).toBe(false);
			expect(trafficPredictionYearsQuery(12, "COLLOCATION", false).enabled).toBe(false);
			expect(trafficPredictionYearsQuery(12, "COLLOCATION", true).enabled).toBe(true);

			const options = trafficPredictionYearsQuery(12, "COLLOCATION");
			expect(options.queryKey).toEqual(["predictions", "traffic", "years", { serviceId: 12, companyType: "COLLOCATION" }]);
		});
	});
});
