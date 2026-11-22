import type { PredictionShareSectionValue } from "./prediction.form.types";
import { describe, expect, it, vi } from "vitest";
import { applyManualShareTemplate, getShareTotal } from "./manual-share-template";

describe("getShareTotal", () => {
	it("calculates total share for selected company IDs", () => {
		const section: PredictionShareSectionValue = {
			mode: "manual",
			selectedCompanyIds: [1, 2],
			shares: {
				1: 40,
				2: 60,
				3: 50, // not selected, should be ignored
			},
		};
		expect(getShareTotal(section)).toBe(100);
	});

	it("treats null, undefined or missing shares as 0", () => {
		const section: PredictionShareSectionValue = {
			mode: "manual",
			selectedCompanyIds: [1, 2, 3],
			shares: {
				1: 30,
				2: null,
			},
		};
		expect(getShareTotal(section)).toBe(30);
	});

	it("returns 0 if selectedCompanyIds is empty", () => {
		const section: PredictionShareSectionValue = {
			mode: "manual",
			selectedCompanyIds: [],
			shares: { 1: 100 },
		};
		expect(getShareTotal(section)).toBe(0);
	});
});

describe("applyManualShareTemplate", () => {
	const emptyTargetSection: PredictionShareSectionValue = {
		mode: "manual",
		selectedCompanyIds: [],
		shares: {},
	};

	it("does nothing if target section is already filled (getShareTotal > 0)", () => {
		const existingTarget: PredictionShareSectionValue = {
			mode: "manual",
			selectedCompanyIds: [1],
			shares: { 1: 50 },
		};

		const getValues = vi.fn().mockImplementation((path: string) => {
			if (path === "serviceFields.manualShares.income")
				return existingTarget;
			return {};
		});
		const setValue = vi.fn();

		applyManualShareTemplate({
			getValues,
			setValue,
			targetPath: "serviceFields.manualShares.income",
		});

		expect(setValue).not.toHaveBeenCalled();
	});

	it("copies share configuration from another manual section that totals 100", () => {
		const completedValueSection: PredictionShareSectionValue = {
			mode: "manual",
			selectedCompanyIds: [10, 20],
			shares: { 10: 40, 20: 60 },
		};

		const manualSharesRoot = {
			value: completedValueSection,
			income: emptyTargetSection,
		};

		const getValues = vi.fn().mockImplementation((path: string) => {
			if (path === "serviceFields.manualShares.income")
				return emptyTargetSection;
			if (path === "serviceFields.manualShares")
				return manualSharesRoot;
			if (path === "serviceFields.manualShares.value")
				return completedValueSection;
			return null;
		});

		const setValue = vi.fn();

		applyManualShareTemplate({
			getValues,
			setValue,
			targetPath: "serviceFields.manualShares.income",
		});

		expect(setValue).toHaveBeenCalledWith(
			"serviceFields.manualShares.income",
			{
				mode: "manual",
				selectedCompanyIds: [10, 20],
				shares: { 10: 40, 20: 60 },
			},
			{ shouldDirty: true, shouldValidate: false },
		);
	});

	it("does not copy if source section mode is not manual or total is not 100", () => {
		const autoSection: PredictionShareSectionValue = {
			mode: "auto",
			selectedCompanyIds: [10],
			shares: { 10: 100 },
		};
		const incompleteSection: PredictionShareSectionValue = {
			mode: "manual",
			selectedCompanyIds: [10],
			shares: { 10: 80 },
		};

		const manualSharesRoot = {
			autoMetric: autoSection,
			incompleteMetric: incompleteSection,
			targetMetric: emptyTargetSection,
		};

		const getValues = vi.fn().mockImplementation((path: string) => {
			if (path === "serviceFields.manualShares.targetMetric")
				return emptyTargetSection;
			if (path === "serviceFields.manualShares")
				return manualSharesRoot;
			if (path === "serviceFields.manualShares.autoMetric")
				return autoSection;
			if (path === "serviceFields.manualShares.incompleteMetric")
				return incompleteSection;
			return null;
		});

		const setValue = vi.fn();

		applyManualShareTemplate({
			getValues,
			setValue,
			targetPath: "serviceFields.manualShares.targetMetric",
		});

		expect(setValue).not.toHaveBeenCalled();
	});

	it("copies SMS channel percentages when extraPathOf is provided and complete (sum 100)", () => {
		const sourceSection: PredictionShareSectionValue = {
			mode: "manual",
			selectedCompanyIds: [1],
			shares: { 1: 100 },
		};
		const completeChannelExtra = {
			MCI_FA: 50,
			IRANCELL_FA: 50,
		};

		const manualSharesRoot = {
			value: sourceSection,
			income: emptyTargetSection,
		};

		const extraPathOf = (sectionPath: string) =>
			sectionPath.replace("manualShares", "channels");

		const getValues = vi.fn().mockImplementation((path: string) => {
			if (path === "serviceFields.manualShares.income")
				return emptyTargetSection;
			if (path === "serviceFields.manualShares")
				return manualSharesRoot;
			if (path === "serviceFields.manualShares.value")
				return sourceSection;
			if (path === "serviceFields.channels.value")
				return completeChannelExtra;
			return null;
		});

		const setValue = vi.fn();

		applyManualShareTemplate({
			getValues,
			setValue,
			targetPath: "serviceFields.manualShares.income",
			extraPathOf,
		});

		expect(setValue).toHaveBeenCalledTimes(2);
		expect(setValue).toHaveBeenNthCalledWith(
			1,
			"serviceFields.manualShares.income",
			{
				mode: "manual",
				selectedCompanyIds: [1],
				shares: { 1: 100 },
			},
			{ shouldDirty: true, shouldValidate: false },
		);
		expect(setValue).toHaveBeenNthCalledWith(
			2,
			"serviceFields.channels.income",
			{
				MCI_FA: 50,
				IRANCELL_FA: 50,
			},
			{ shouldDirty: true, shouldValidate: false },
		);
	});

	it("skips source if extraPathOf is provided but channel extra does not total 100", () => {
		const sourceSection: PredictionShareSectionValue = {
			mode: "manual",
			selectedCompanyIds: [1],
			shares: { 1: 100 },
		};
		const incompleteChannelExtra = {
			MCI_FA: 40,
			IRANCELL_FA: 40, // sum is 80, not 100
		};

		const manualSharesRoot = {
			value: sourceSection,
			income: emptyTargetSection,
		};

		const extraPathOf = (sectionPath: string) =>
			sectionPath.replace("manualShares", "channels");

		const getValues = vi.fn().mockImplementation((path: string) => {
			if (path === "serviceFields.manualShares.income")
				return emptyTargetSection;
			if (path === "serviceFields.manualShares")
				return manualSharesRoot;
			if (path === "serviceFields.manualShares.value")
				return sourceSection;
			if (path === "serviceFields.channels.value")
				return incompleteChannelExtra;
			return null;
		});

		const setValue = vi.fn();

		applyManualShareTemplate({
			getValues,
			setValue,
			targetPath: "serviceFields.manualShares.income",
			extraPathOf,
		});

		expect(setValue).not.toHaveBeenCalled();
	});
});
