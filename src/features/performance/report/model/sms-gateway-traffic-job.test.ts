import type { SmsGatewayTrafficReportResult } from "#src/features/performance/api/performances.api";
import { describe, expect, it } from "vitest";
import { canSubmitTrafficJob, initialTrafficJobState, isTrafficJobLocked, trafficJobReducer } from "./sms-gateway-traffic-job";

const job = (status: SmsGatewayTrafficReportResult["status"], extra: Partial<SmsGatewayTrafficReportResult> = {}) => ({ job_id: 7, status, ...extra });

describe("trafficJobReducer", () => {
	it("locks while the job is running and unlocks on SUCCESS", () => {
		const running = trafficJobReducer(initialTrafficJobState, { type: "JOB_RESULT", data: job("RUNNING"), failedMessage: "x" });
		expect(isTrafficJobLocked(running)).toBe(true);
		const done = trafficJobReducer(running, { type: "JOB_RESULT", data: job("SUCCESS", { count: 1 }), failedMessage: "x" });
		expect(canSubmitTrafficJob(done)).toBe(true);
		expect(done.result?.count).toBe(1);
	});

	it("shows the backend error on FAILED and falls back to the default message", () => {
		const withError = trafficJobReducer(initialTrafficJobState, { type: "JOB_RESULT", data: job("FAILED", { error: "boom" }), failedMessage: "fallback" });
		expect(withError.lastError).toBe("boom");
		const noError = trafficJobReducer(initialTrafficJobState, { type: "JOB_RESULT", data: job("FAILED"), failedMessage: "fallback" });
		expect(noError.lastError).toBe("fallback");
		expect(noError.phase).toBe("ready");
	});

	it("follows the existing job on 409 instead of failing", () => {
		const state = trafficJobReducer({ ...initialTrafficJobState, phase: "ready" }, { type: "SUBMIT_CONFLICT", jobId: 3, status: "PENDING" });
		expect(state).toMatchObject({ phase: "locked", activeJobId: 3, jobStatus: "PENDING", lastError: null });
	});

	it("treats 404 on latest as no previous job", () => {
		expect(trafficJobReducer(initialTrafficJobState, { type: "CHECK_NOT_FOUND" })).toMatchObject({ phase: "ready", activeJobId: null });
	});

	it("handles CHECK_START and CHECK_ERROR", () => {
		const checking = trafficJobReducer({ ...initialTrafficJobState, lastError: "old error" }, { type: "CHECK_START" });
		expect(checking.phase).toBe("checking");
		expect(checking.lastError).toBeNull();

		const errorState = trafficJobReducer(checking, { type: "CHECK_ERROR", message: "network error" });
		expect(errorState.phase).toBe("ready");
		expect(errorState.lastError).toBe("network error");
	});

	it("handles POLL_TIMEOUT by resetting to ready with error message", () => {
		const lockedState = { ...initialTrafficJobState, phase: "locked" as const, activeJobId: 10 };
		const timeoutState = trafficJobReducer(lockedState, { type: "POLL_TIMEOUT", message: "timed out" });
		expect(timeoutState.phase).toBe("ready");
		expect(timeoutState.lastError).toBe("timed out");
	});

	it("handles complete submission lifecycle: start, accept, reject", () => {
		const startState = trafficJobReducer({ ...initialTrafficJobState, phase: "ready" }, { type: "SUBMIT_START" });
		expect(startState.submitting).toBe(true);
		expect(canSubmitTrafficJob(startState)).toBe(false);

		const acceptedState = trafficJobReducer(startState, {
			type: "SUBMIT_ACCEPTED",
			jobId: 101,
			filters: { company_id: 1 },
		});
		expect(acceptedState.submitting).toBe(false);
		expect(acceptedState.phase).toBe("locked");
		expect(acceptedState.activeJobId).toBe(101);
		expect(acceptedState.jobStatus).toBe("PENDING");
		expect(acceptedState.submittedFilters).toEqual({ company_id: 1 });

		const rejectedState = trafficJobReducer(startState, { type: "SUBMIT_REJECTED", message: "invalid payload" });
		expect(rejectedState.submitting).toBe(false);
		expect(rejectedState.lastError).toBe("invalid payload");
	});
});
