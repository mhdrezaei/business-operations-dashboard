import { describe, expect, it } from "vitest";
import {
	companyTypeMatches,
	getCompanyTypeToken,
	normalizeCompanyTypeToken,
} from "./company-type.helpers";

describe("normalizeCompanyTypeToken", () => {
	it("returns uppercase trimmed string for valid string input", () => {
		expect(normalizeCompanyTypeToken("ipg")).toBe("IPG");
		expect(normalizeCompanyTypeToken("  Collocation  ")).toBe("COLLOCATION");
		expect(normalizeCompanyTypeToken("CP")).toBe("CP");
	});

	it("returns null for non-string, empty, or whitespace-only inputs", () => {
		expect(normalizeCompanyTypeToken("")).toBeNull();
		expect(normalizeCompanyTypeToken("   ")).toBeNull();
		expect(normalizeCompanyTypeToken(null)).toBeNull();
		expect(normalizeCompanyTypeToken(undefined)).toBeNull();
		expect(normalizeCompanyTypeToken(123)).toBeNull();
		expect(normalizeCompanyTypeToken({})).toBeNull();
	});
});

describe("getCompanyTypeToken", () => {
	it("extracts token from string value", () => {
		expect(getCompanyTypeToken("ipg")).toBe("IPG");
		expect(getCompanyTypeToken("  collocation  ")).toBe("COLLOCATION");
	});

	it("extracts first token from object value (keys or values)", () => {
		expect(getCompanyTypeToken({ IPG: "IPG Company" })).toBe("IPG");
		expect(getCompanyTypeToken({ type: "PSP" })).toBe("TYPE");
		expect(getCompanyTypeToken({ "": "VALID_VALUE" })).toBe("VALID_VALUE");
	});

	it("returns null for empty, null, undefined, array, or non-object values", () => {
		expect(getCompanyTypeToken(null)).toBeNull();
		expect(getCompanyTypeToken(undefined)).toBeNull();
		expect(getCompanyTypeToken("")).toBeNull();
		expect(getCompanyTypeToken([])).toBeNull();
		expect(getCompanyTypeToken(123)).toBeNull();
		expect(getCompanyTypeToken({})).toBeNull();
	});
});

describe("companyTypeMatches", () => {
	it("returns false if selectedType is empty or nullish", () => {
		expect(companyTypeMatches("IPG", null)).toBe(false);
		expect(companyTypeMatches("IPG", undefined)).toBe(false);
		expect(companyTypeMatches("IPG", "")).toBe(false);
		expect(companyTypeMatches("IPG", "   ")).toBe(false);
	});

	it("matches string companyType against selectedType case-insensitively", () => {
		expect(companyTypeMatches("IPG", "ipg")).toBe(true);
		expect(companyTypeMatches("ipg", "IPG")).toBe(true);
		expect(companyTypeMatches("  collocation  ", "COLLOCATION")).toBe(true);
		expect(companyTypeMatches("CP", "IPG")).toBe(false);
	});

	it("matches object companyType if selectedType appears in keys or values", () => {
		const recordWithKey = { IPG: "Internet Payment Gateway" };
		expect(companyTypeMatches(recordWithKey, "ipg")).toBe(true);
		expect(companyTypeMatches(recordWithKey, "internet payment gateway")).toBe(true);
		expect(companyTypeMatches(recordWithKey, "CP")).toBe(false);

		const recordWithValue = { company_type: "COLLOCATION" };
		expect(companyTypeMatches(recordWithValue, "collocation")).toBe(true);
		expect(companyTypeMatches(recordWithValue, "company_type")).toBe(true);
	});

	it("returns false when companyType is nullish or non-matching", () => {
		expect(companyTypeMatches(null, "IPG")).toBe(false);
		expect(companyTypeMatches(undefined, "IPG")).toBe(false);
		expect(companyTypeMatches({}, "IPG")).toBe(false);
		expect(companyTypeMatches([], "IPG")).toBe(false);
	});
});
