/**
 * PREMIUM traffic uses different API names than every other company type:
 * `value` -> `telecom_traffic`, `value_receive` -> `karashab_traffic` (and their *_display / *_mbps / *_gb_month variants).
 * The UI works with the canonical (`value*`) names; this module is the only place that translates to/from the PREMIUM wire names.
 */

const PREMIUM_COMPANY_TYPE = "PREMIUM";

/** Canonical name -> PREMIUM name for response rows, totals and summary blocks. */
const PREMIUM_RESPONSE_FIELDS: Array<readonly [string, string]> = [
	["value", "telecom_traffic"],
	["value_receive", "karashab_traffic"],
	["value_display", "telecom_traffic_display"],
	["value_receive_display", "karashab_traffic_display"],
	["value_mbps", "telecom_traffic_mbps"],
	["value_receive_mbps", "karashab_traffic_mbps"],
	["value_gb_month", "telecom_traffic_gb_month"],
	["value_receive_gb_month", "karashab_traffic_gb_month"],
];

/** Canonical name -> PREMIUM name for create/update payloads (single record and monthly tehran/county). */
const PREMIUM_PAYLOAD_FIELDS: Array<readonly [string, string]> = [
	["value", "telecom_traffic"],
	["value_receive", "karashab_traffic"],
	["tehran_value", "tehran_telecom_traffic"],
	["tehran_value_receive", "tehran_karashab_traffic"],
	["county_value", "county_telecom_traffic"],
	["county_value_receive", "county_karashab_traffic"],
];

type UnknownRecord = Record<string, unknown>;

function toTokens(companyType: unknown): string[] {
	const raw = Array.isArray(companyType) ? companyType : String(companyType ?? "").split(",");
	return raw.map(item => String(item).trim().toUpperCase()).filter(Boolean);
}

export function isPremiumCompanyType(companyType: unknown) {
	return typeof companyType === "string" && companyType.trim().toUpperCase() === PREMIUM_COMPANY_TYPE;
}

/** How a traffic report shows volumes: PREMIUM-only uses its own names, PREMIUM mixed with other types has no volumes at all. */
export type TrafficVolumeMode = "default" | "premium" | "hidden";

export function getTrafficVolumeMode(companyTypeSelection: unknown): TrafficVolumeMode {
	const tokens = toTokens(companyTypeSelection);
	if (!tokens.includes(PREMIUM_COMPANY_TYPE))
		return "default";
	return tokens.length === 1 ? "premium" : "hidden";
}

function renameFields(source: UnknownRecord, pairs: Array<readonly [string, string]>, direction: "toCanonical" | "toPremium"): UnknownRecord {
	const result: UnknownRecord = { ...source };
	pairs.forEach(([canonical, premium]) => {
		const [from, to] = direction === "toCanonical" ? [premium, canonical] : [canonical, premium];
		if (from in result) {
			result[to] = result[from];
			delete result[from];
		}
	});
	return result;
}

/** Maps a response (row, totals, summary tree) with PREMIUM names to the canonical names at every depth; other data passes through. */
export function normalizeTrafficRecord<T>(record: T): T {
	if (Array.isArray(record))
		return record.map(item => normalizeTrafficRecord(item)) as T;
	if (record == null || typeof record !== "object")
		return record;
	const renamed = renameFields(record as UnknownRecord, PREMIUM_RESPONSE_FIELDS, "toCanonical");
	return Object.fromEntries(Object.entries(renamed).map(([key, value]) => [key, normalizeTrafficRecord(value)])) as T;
}

/** Converts a canonical create/update payload to the PREMIUM wire names; any other company type is returned unchanged. */
export function toTrafficPayload<T extends UnknownRecord>(companyType: unknown, payload: T): T {
	return isPremiumCompanyType(companyType)
		? renameFields(payload, PREMIUM_PAYLOAD_FIELDS, "toPremium") as T
		: payload;
}

/** PREMIUM backend validation-error key -> form field path, so server errors render next to the right input. */
const PREMIUM_ERROR_FIELD_PATHS: Record<string, string> = {
	tehran_telecom_traffic: "serviceFields.tehranValue",
	tehran_karashab_traffic: "serviceFields.tehranValueReceive",
	county_telecom_traffic: "serviceFields.countyValue",
	county_karashab_traffic: "serviceFields.countyValueReceive",
};

function firstMessage(value: unknown): string | null {
	if (typeof value === "string")
		return value.trim() || null;
	if (Array.isArray(value))
		return value.map(firstMessage).find(Boolean) ?? null;
	return null;
}

/** Reads a failed request's JSON body and returns `{ formFieldPath: message }` for the PREMIUM traffic keys it contains. */
export async function readPremiumTrafficFieldErrors(error: unknown): Promise<Record<string, string>> {
	const response = (error as { response?: Response } | null)?.response;
	if (!response)
		return {};
	try {
		const data = await response.clone().json() as UnknownRecord;
		return Object.fromEntries(
			Object.entries(PREMIUM_ERROR_FIELD_PATHS)
				.map(([key, path]) => [path, firstMessage(data?.[key])] as const)
				.filter((entry): entry is readonly [string, string] => entry[1] != null),
		);
	}
	catch {
		return {};
	}
}
