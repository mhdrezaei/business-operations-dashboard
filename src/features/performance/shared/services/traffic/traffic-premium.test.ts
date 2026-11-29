import { describe, expect, it } from "vitest";
import { getTrafficVolumeMode, normalizeTrafficRecord, toTrafficPayload } from "./traffic-premium";

describe("getTrafficVolumeMode", () => {
	it("distinguishes PREMIUM-only, mixed and other selections", () => {
		expect(getTrafficVolumeMode(["PREMIUM"])).toBe("premium");
		expect(getTrafficVolumeMode("premium")).toBe("premium");
		expect(getTrafficVolumeMode("CP,IXP,TCI,PREMIUM")).toBe("hidden");
		expect(getTrafficVolumeMode(["CP", "IXP"])).toBe("default");
		expect(getTrafficVolumeMode(null)).toBe("default");
	});
});

describe("normalizeTrafficRecord", () => {
	it("maps PREMIUM names to canonical names at any depth, keeping negative profit", () => {
		expect(normalizeTrafficRecord({
			company_type: "PREMIUM",
			telecom_traffic: "10",
			karashab_traffic_mbps: 2,
			profit: "-5.00",
			traffic_locations: [{ telecom_traffic_display: "10", karashab_traffic_gb_month: 4 }],
		})).toEqual({
			company_type: "PREMIUM",
			value: "10",
			value_receive_mbps: 2,
			profit: "-5.00",
			traffic_locations: [{ value_display: "10", value_receive_gb_month: 4 }],
		});
	});

	it("leaves other company types untouched", () => {
		const row = { company_type: "CP", value: 1, value_receive: 2, value_mbps: 3 };
		expect(normalizeTrafficRecord(row)).toEqual(row);
	});
});

describe("toTrafficPayload", () => {
	const payload = { company_type: "PREMIUM", tehran_value: 1, tehran_value_receive: 2, county_value: 3, county_value_receive: 4, value: 5, value_receive: 6 };

	it("renames the volume keys for PREMIUM only", () => {
		expect(toTrafficPayload("PREMIUM", payload)).toEqual({
			company_type: "PREMIUM",
			tehran_telecom_traffic: 1,
			tehran_karashab_traffic: 2,
			county_telecom_traffic: 3,
			county_karashab_traffic: 4,
			telecom_traffic: 5,
			karashab_traffic: 6,
		});
		expect(toTrafficPayload("CP", payload)).toBe(payload);
	});
});
