import type { PredictionFormValues } from "../../../model/prediction.form.types";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { QuarterDistributionSection } from "./QuarterDistributionSection";

function TestHarness({
	initialQuarters = [null, null, null, null],
}: {
	initialQuarters?: [number | null, number | null, number | null, number | null]
}) {
	const form = useForm<PredictionFormValues>({
		defaultValues: {
			recordId: null,
			serviceId: 1,
			serviceCode: "openapi",
			fiscalYear: 1404,
			note: "",
			serviceFields: {
				q1Percent: initialQuarters[0],
				q2Percent: initialQuarters[1],
				q3Percent: initialQuarters[2],
				q4Percent: initialQuarters[3],
			},
		},
		mode: "all",
	});

	const q4Value = form.watch("serviceFields.q4Percent" as any);

	return (
		<FormProvider {...form}>
			<form onSubmit={form.handleSubmit(() => {})}>
				<QuarterDistributionSection />
				<div data-testid="q4-value">{q4Value == null ? "EMPTY" : String(q4Value)}</div>
				<button type="submit" data-testid="submit-btn">Submit</button>
			</form>
		</FormProvider>
	);
}

describe("quarterDistributionSection", () => {
	it("automatically calculates Q4 as (100 - sum(Q1, Q2, Q3)) when first 3 quarters are filled", async () => {
		const { container } = render(<TestHarness />);
		const inputs = container.querySelectorAll("input");

		expect(inputs).toHaveLength(4);
		// Q4 is disabled
		expect(inputs[3]).toBeDisabled();

		// Enter Q1 = 20, Q2 = 30, Q3 = 10 -> Expected Q4 = 40
		fireEvent.change(inputs[0], { target: { value: "20" } });
		fireEvent.change(inputs[1], { target: { value: "30" } });
		fireEvent.change(inputs[2], { target: { value: "10" } });

		await waitFor(() => {
			expect(screen.getByTestId("q4-value")).toHaveTextContent("40");
		});
	});

	it("keeps Q4 empty/null when sum of Q1, Q2, Q3 >= 100", async () => {
		const { container } = render(<TestHarness />);
		const inputs = container.querySelectorAll("input");

		// Enter Q1 = 50, Q2 = 30, Q3 = 20 (Sum = 100, remaining = 0 < 1)
		fireEvent.change(inputs[0], { target: { value: "50" } });
		fireEvent.change(inputs[1], { target: { value: "30" } });
		fireEvent.change(inputs[2], { target: { value: "20" } });

		// Trigger submit to activate error displays
		fireEvent.click(screen.getByTestId("submit-btn"));

		await waitFor(() => {
			expect(screen.getByTestId("q4-value")).toHaveTextContent("EMPTY");
		});

		// Enter Q1 = 60, Q2 = 30, Q3 = 20 (Sum = 110, remaining = -10 < 1)
		fireEvent.change(inputs[0], { target: { value: "60" } });

		await waitFor(() => {
			expect(screen.getByTestId("q4-value")).toHaveTextContent("EMPTY");
		});
	});

	it("resets Q4 to null if any of the first three quarters is cleared", async () => {
		const { container } = render(
			<TestHarness initialQuarters={[25, 25, 25, 25]} />,
		);
		const inputs = container.querySelectorAll("input");

		expect(screen.getByTestId("q4-value")).toHaveTextContent("25");

		// Clear Q2
		fireEvent.change(inputs[1], { target: { value: "" } });

		await waitFor(() => {
			expect(screen.getByTestId("q4-value")).toHaveTextContent("EMPTY");
		});
	});
});
