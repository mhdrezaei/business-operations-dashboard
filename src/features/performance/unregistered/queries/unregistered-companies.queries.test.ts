import { fetchCompaniesByService } from "#src/api/common/common.api";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { unregisteredCompaniesQuery } from "./unregistered-companies.queries";

vi.mock("#src/api/common/common.api", () => ({
	fetchCompaniesByService: vi.fn(),
}));

describe("unregisteredCompaniesQuery", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("configures queryKey and staleTime with serviceId and companyType", () => {
		const options = unregisteredCompaniesQuery(10, "CP");
		expect(options.queryKey).toEqual([
			"performances",
			"unregistered-companies",
			{ serviceId: 10, companyType: "CP" },
		]);
		expect(options.staleTime).toBe(2 * 60 * 1000);
	});

	it("configures queryKey properly when companyType is undefined", () => {
		const options = unregisteredCompaniesQuery(5, undefined);
		expect(options.queryKey).toEqual([
			"performances",
			"unregistered-companies",
			{ serviceId: 5, companyType: undefined },
		]);
	});

	it("executes queryFn by delegating to fetchCompaniesByService with pageSize 1000", async () => {
		const mockResponse = {
			count: 2,
			results: [
				{ id: 101, name: "Company A" },
				{ id: 102, name: "Company B" },
			],
		};
		vi.mocked(fetchCompaniesByService).mockResolvedValue(mockResponse as any);

		const options = unregisteredCompaniesQuery(12, "AGGREGATOR");
		const result = await options.queryFn?.({} as any);

		expect(fetchCompaniesByService).toHaveBeenCalledWith(12, {
			companyType: "AGGREGATOR",
			pageSize: 1000,
		});
		expect(result).toEqual(mockResponse);
	});
});
