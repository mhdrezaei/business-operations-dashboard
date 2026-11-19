import type { SmsGatewayTrafficReportResult } from "#src/features/performance/api/performances.api";
import {
	createSmsGatewayTrafficReport,
	fetchSmsGatewayTrafficReport,
	fetchSmsGatewayTrafficReportStatus,
} from "#src/features/performance/api/performances.api";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSmsGatewayTrafficReportJob } from "./use-sms-gateway-traffic-report-job";

vi.mock("react-i18next", () => ({
	// eslint-disable-next-line react-hooks-extra/no-unnecessary-use-prefix
	useTranslation: () => ({
		t: (key: string) => key,
	}),
}));

vi.mock("#src/features/performance/api/performances.api", () => ({
	fetchSmsGatewayTrafficReport: vi.fn(),
	fetchSmsGatewayTrafficReportStatus: vi.fn(),
	createSmsGatewayTrafficReport: vi.fn(),
}));

vi.mock("#src/utils/request/error-response", () => ({
	getRequestErrorMessage: vi.fn(async (error: unknown, fallback: string) => {
		if (error instanceof Error && error.message)
			return error.message;
		return fallback;
	}),
}));

describe("useSmsGatewayTrafficReportJob", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("initializes with checking phase and transitions to ready when initial fetch is 404 (no previous job)", async () => {
		const notFoundError = { response: { status: 404 } };
		vi.mocked(fetchSmsGatewayTrafficReport).mockRejectedValueOnce(notFoundError);

		const { result } = renderHook(() => useSmsGatewayTrafficReportJob());

		expect(result.current.state.phase).toBe("checking");

		await waitFor(() => {
			expect(result.current.state.phase).toBe("ready");
		});

		expect(result.current.state.activeJobId).toBeNull();
		expect(result.current.canSubmit).toBe(true);
		expect(result.current.isLocked).toBe(false);
	});

	it("transitions to ready with lastError when initial fetch fails with a non-404 error", async () => {
		vi.mocked(fetchSmsGatewayTrafficReport).mockRejectedValueOnce(new Error("Network failed"));

		const { result } = renderHook(() => useSmsGatewayTrafficReportJob());

		await waitFor(() => {
			expect(result.current.state.phase).toBe("ready");
		});

		expect(result.current.state.lastError).toBeTruthy();
		expect(result.current.canSubmit).toBe(true);
	});

	it("hydrates previous successful job without starting polling", async () => {
		const successJob: SmsGatewayTrafficReportResult = {
			job_id: 42,
			status: "SUCCESS",
			count: 10,
			results: [],
		};
		vi.mocked(fetchSmsGatewayTrafficReport).mockResolvedValueOnce(successJob);

		const { result } = renderHook(() => useSmsGatewayTrafficReportJob());

		await waitFor(() => {
			expect(result.current.state.phase).toBe("ready");
		});

		expect(result.current.state.activeJobId).toBe(42);
		expect(result.current.state.jobStatus).toBe("SUCCESS");
		expect(result.current.state.result).toEqual(successJob);
		expect(fetchSmsGatewayTrafficReportStatus).not.toHaveBeenCalled();
	});

	it("hydrates active job on mount and polls until completion", async () => {
		const runningJob: SmsGatewayTrafficReportResult = {
			job_id: 10,
			status: "RUNNING",
		};
		const completedJob: SmsGatewayTrafficReportResult = {
			job_id: 10,
			status: "SUCCESS",
			count: 5,
			results: [],
		};

		vi.mocked(fetchSmsGatewayTrafficReport).mockResolvedValueOnce(runningJob);
		vi.mocked(fetchSmsGatewayTrafficReportStatus).mockResolvedValueOnce(completedJob);

		const { result } = renderHook(() => useSmsGatewayTrafficReportJob());

		await waitFor(() => {
			expect(result.current.state.phase).toBe("ready");
		});

		expect(result.current.state.jobStatus).toBe("SUCCESS");
		expect(result.current.state.result).toEqual(completedJob);
		expect(fetchSmsGatewayTrafficReportStatus).toHaveBeenCalledWith(10, { page: 1, pageSize: 20 });
	});

	it("submits a new traffic report job and polls to completion", async () => {
		const notFoundError = { response: { status: 404 } };
		vi.mocked(fetchSmsGatewayTrafficReport).mockRejectedValueOnce(notFoundError);

		const acceptedJob: SmsGatewayTrafficReportResult = {
			job_id: 99,
			status: "PENDING",
		};
		const completedJob: SmsGatewayTrafficReportResult = {
			job_id: 99,
			status: "SUCCESS",
			count: 3,
			results: [],
		};

		vi.mocked(createSmsGatewayTrafficReport).mockResolvedValueOnce(acceptedJob);
		vi.mocked(fetchSmsGatewayTrafficReportStatus).mockResolvedValueOnce(completedJob);

		const { result } = renderHook(() => useSmsGatewayTrafficReportJob());

		await waitFor(() => {
			expect(result.current.canSubmit).toBe(true);
		});

		await act(async () => {
			await result.current.submit({ operator: "MCI" });
		});

		expect(createSmsGatewayTrafficReport).toHaveBeenCalledWith({ operator: "MCI" });

		await waitFor(() => {
			expect(result.current.state.phase).toBe("ready");
			expect(result.current.state.jobStatus).toBe("SUCCESS");
		});

		expect(result.current.state.result).toEqual(completedJob);
	});

	it("handles 409 Conflict during submit by following the in-flight job", async () => {
		const notFoundError = { response: { status: 404 } };
		vi.mocked(fetchSmsGatewayTrafficReport).mockRejectedValueOnce(notFoundError);

		const conflictResponse = {
			status: 409,
			clone: () => ({
				json: async () => ({ job_id: 88, status: "RUNNING" }),
			}),
		};
		const conflictError = { response: conflictResponse };

		const completedJob: SmsGatewayTrafficReportResult = {
			job_id: 88,
			status: "SUCCESS",
			count: 12,
			results: [],
		};

		vi.mocked(createSmsGatewayTrafficReport).mockRejectedValueOnce(conflictError);
		vi.mocked(fetchSmsGatewayTrafficReportStatus).mockResolvedValueOnce(completedJob);

		const { result } = renderHook(() => useSmsGatewayTrafficReportJob());

		await waitFor(() => {
			expect(result.current.canSubmit).toBe(true);
		});

		await act(async () => {
			await result.current.submit({ operator: "IRANCELL" });
		});

		await waitFor(() => {
			expect(result.current.state.phase).toBe("ready");
		});

		expect(result.current.state.activeJobId).toBe(88);
		expect(result.current.state.jobStatus).toBe("SUCCESS");
		expect(fetchSmsGatewayTrafficReportStatus).toHaveBeenCalledWith(88, { page: 1, pageSize: 20 });
	});

	it("handles FAILED job status returned from polling", async () => {
		const notFoundError = { response: { status: 404 } };
		vi.mocked(fetchSmsGatewayTrafficReport).mockRejectedValueOnce(notFoundError);

		const acceptedJob: SmsGatewayTrafficReportResult = {
			job_id: 77,
			status: "PENDING",
		};
		const failedJob: SmsGatewayTrafficReportResult = {
			job_id: 77,
			status: "FAILED",
			error: "Out of memory",
		};

		vi.mocked(createSmsGatewayTrafficReport).mockResolvedValueOnce(acceptedJob);
		vi.mocked(fetchSmsGatewayTrafficReportStatus).mockResolvedValueOnce(failedJob);

		const { result } = renderHook(() => useSmsGatewayTrafficReportJob());

		await waitFor(() => {
			expect(result.current.canSubmit).toBe(true);
		});

		await act(async () => {
			await result.current.submit({});
		});

		await waitFor(() => {
			expect(result.current.state.phase).toBe("ready");
		});

		expect(result.current.state.jobStatus).toBe("FAILED");
		expect(result.current.state.lastError).toBe("Out of memory");
		expect(result.current.canSubmit).toBe(true);
	});

	it("repaginates when changePage is called on a successful job", async () => {
		const successJob: SmsGatewayTrafficReportResult = {
			job_id: 55,
			status: "SUCCESS",
			count: 100,
			results: [],
		};
		const page2Result: SmsGatewayTrafficReportResult = {
			job_id: 55,
			status: "SUCCESS",
			count: 100,
			results: [{ id: 2 } as never],
		};

		vi.mocked(fetchSmsGatewayTrafficReport).mockResolvedValueOnce(successJob);
		vi.mocked(fetchSmsGatewayTrafficReportStatus).mockResolvedValueOnce(page2Result);

		const { result } = renderHook(() => useSmsGatewayTrafficReportJob());

		await waitFor(() => {
			expect(result.current.state.phase).toBe("ready");
		});

		await act(async () => {
			await result.current.changePage(2, 50);
		});

		expect(result.current.page).toBe(2);
		expect(result.current.pageSize).toBe(50);
		expect(fetchSmsGatewayTrafficReportStatus).toHaveBeenCalledWith(55, { page: 2, pageSize: 50 });
		expect(result.current.state.result).toEqual(page2Result);
	});
});
