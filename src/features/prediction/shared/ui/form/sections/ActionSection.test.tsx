import { fireEvent, render, screen } from "@testing-library/react";
import i18next from "i18next";
import { describe, expect, it, vi } from "vitest";
import { ActionSection } from "./ActionSection";

describe("actionSection", () => {
	it("triggers onSubmit with create_reset mode when clicking the primary submit button", () => {
		const onSubmit = vi.fn();
		const onClear = vi.fn();

		render(<ActionSection onSubmit={onSubmit} onClear={onClear} />);

		const submitButton = screen.getByText(i18next.t("prediction.actions.submit"));
		fireEvent.click(submitButton);

		expect(onSubmit).toHaveBeenCalledWith("create_reset");
		expect(onClear).not.toHaveBeenCalled();
	});

	it("triggers onSubmit with create_another mode when clicking submit and create another button", () => {
		const onSubmit = vi.fn();
		const onClear = vi.fn();

		render(<ActionSection onSubmit={onSubmit} onClear={onClear} />);

		const createAnotherButton = screen.getByText(i18next.t("prediction.actions.submitAndCreateAnother"));
		fireEvent.click(createAnotherButton);

		expect(onSubmit).toHaveBeenCalledWith("create_another");
	});

	it("triggers onSubmit with create_and_edit mode when clicking submit and edit button", () => {
		const onSubmit = vi.fn();
		const onClear = vi.fn();

		render(<ActionSection onSubmit={onSubmit} onClear={onClear} />);

		const submitAndEditButton = screen.getByText(i18next.t("prediction.actions.submitAndEdit"));
		fireEvent.click(submitAndEditButton);

		expect(onSubmit).toHaveBeenCalledWith("create_and_edit");
	});

	it("calls onClear when clear form button is clicked", () => {
		const onSubmit = vi.fn();
		const onClear = vi.fn();

		render(<ActionSection onSubmit={onSubmit} onClear={onClear} />);

		const clearButton = screen.getByText(i18next.t("prediction.actions.clearForm"));
		fireEvent.click(clearButton);

		expect(onClear).toHaveBeenCalledTimes(1);
		expect(onSubmit).not.toHaveBeenCalled();
	});

	it("disables all action buttons when submitting is true", () => {
		const onSubmit = vi.fn();
		const onClear = vi.fn();

		render(<ActionSection submitting={true} onSubmit={onSubmit} onClear={onClear} />);

		const clearButton = screen.getByText(i18next.t("prediction.actions.clearForm")).closest("button");
		const submitButton = screen.getByText(i18next.t("prediction.actions.submit")).closest("button");
		const createAnotherButton = screen.getByText(i18next.t("prediction.actions.submitAndCreateAnother")).closest("button");
		const submitAndEditButton = screen.getByText(i18next.t("prediction.actions.submitAndEdit")).closest("button");

		expect(clearButton).toBeDisabled();
		expect(submitButton).toBeDisabled();
		expect(createAnotherButton).toBeDisabled();
		expect(submitAndEditButton).toBeDisabled();
	});

	it("disables primary submit buttons when disabled prop is true", () => {
		const onSubmit = vi.fn();
		const onClear = vi.fn();

		render(<ActionSection disabled={true} onSubmit={onSubmit} onClear={onClear} />);

		const clearButton = screen.getByText(i18next.t("prediction.actions.clearForm")).closest("button");
		const submitButton = screen.getByText(i18next.t("prediction.actions.submit")).closest("button");

		expect(clearButton).not.toBeDisabled();
		expect(submitButton).toBeDisabled();
	});
});
