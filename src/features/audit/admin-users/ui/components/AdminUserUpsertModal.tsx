import type { AdminUserFormValues } from "../../model/admin-user-upsert.schema";
import type { AdminUserDto, AdminUserUpsertPayload } from "../../model/admin-users.types";

import { BasicButton } from "#src/components";
import { normalizeIranMobile, toBackendMobile } from "#src/shared/lib/iran-mobile";
import { RHFProText } from "#src/shared/ui/rhf-pro"; // اگر کامپوننت‌های RHF شما متفاوت است جایگزین کن
import { useUserStore } from "#src/store";

import { zodResolver } from "@hookform/resolvers/zod";
import { Card, Modal } from "antd";

import React, { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { adminUserUpsertSchema } from "../../model/admin-user-upsert.schema";
import "./admin-user-upsert-modal.css";

interface Props {
	open: boolean
	mode: "create" | "edit"
	loading?: boolean
	initial?: AdminUserDto | null
	onClose: () => void
	onSubmit: (values: AdminUserUpsertPayload) => Promise<void> | void
}

export function AdminUserUpsertModal({ open, mode, loading, initial, onClose, onSubmit }: Props) {
	const [saving, setSaving] = useState(false);
	// فقط superuser اجازه‌ی تغییر staff دارد؛ برای staff ارسال is_staff باعث ۴۰۰ می‌شود
	const canEditStaff = useUserStore(state => state.is_superuser);

	const defaultValues = useMemo<AdminUserFormValues>(() => {
		if (!initial) {
			return {
				username: "",
				first_name: "",
				last_name: "",
				email: "",
				mobile: "",
				national_code: "",
				is_active: true,
				is_staff: false,
				password: "",
				confirmPassword: "",
			};
		}

		return {
			username: initial.username ?? "",
			first_name: initial.first_name ?? "",
			last_name: initial.last_name ?? "",
			email: initial.email ?? "",
			mobile: normalizeIranMobile(initial.mobile ?? ""),
			national_code: initial.national_code ?? "",
			is_active: !!initial.is_active,
			is_staff: !!initial.is_staff,
			password: "",
			confirmPassword: "",
		};
	}, [initial]);

	const form = useForm<AdminUserFormValues>({
		defaultValues,
		resolver: zodResolver(adminUserUpsertSchema(mode)) as any,
		mode: "onTouched",
	});
	useEffect(() => {
		if (!open)
			return;
		form.reset(defaultValues);
	}, [open, defaultValues]);

	const password = form.watch("password");
	useEffect(() => {
		if (password || form.getFieldState("confirmPassword").error)
			void form.trigger("confirmPassword");
	}, [password]);

	const title = mode === "create" ? "ایجاد کاربر" : "ویرایش کاربر";
	const fieldClassName = "admin-user-upsert-field";
	const {
		formState: { isDirty, isValid },
	} = form;
	return (
		<Modal
			open={open}
			onCancel={onClose}
			title={title}
			footer={null}
			width={720}
			destroyOnHidden
		>
			{
				loading
					? null
					: (
						<FormProvider {...form}>
							<form
								onSubmit={form.handleSubmit(async (values) => {
									setSaving(true);
									try {
										// در حالت edit اگر پسورد خالی بود، ارسالش نکن
										const { confirmPassword: _confirmPassword, is_staff, ...rest } = values;
										const payload: AdminUserUpsertPayload = {
											...rest,
											mobile: toBackendMobile(values.mobile),
											national_code: values.national_code || null,
											...(canEditStaff ? { is_staff } : {}),
										};
										if (!payload.password) {
											delete payload.password;
										}
										await onSubmit(payload);
										onClose();
									}
									finally {
										setSaving(false);
									}
								})}

							>
								<Card>
									<div className="grid grid-cols-2 gap-3">
										<RHFProText name="username" label="نام کاربری" formItemProps={{ className: fieldClassName }} />
										<RHFProText name="email" label="ایمیل" formItemProps={{ className: fieldClassName }} />

										<RHFProText name="first_name" label="نام" formItemProps={{ className: fieldClassName }} />
										<RHFProText name="last_name" label="نام خانوادگی" formItemProps={{ className: fieldClassName }} />

										<RHFProText name="mobile" label="موبایل" formItemProps={{ className: fieldClassName }} />
										<RHFProText name="national_code" label="کد ملی" formItemProps={{ className: fieldClassName }} />

										<RHFProText
											name="password"
											label={mode === "create" ? "رمز عبور" : "رمز عبور جدید (اختیاری)"}
											inputProps={{ type: "password", autoComplete: "new-password" }}
											formItemProps={{ className: `${fieldClassName} admin-user-upsert-field--long-label col-span-2` }}
										/>
										<RHFProText
											name="confirmPassword"
											label="تکرار رمز عبور"
											inputProps={{ type: "password", autoComplete: "new-password" }}
											formItemProps={{ className: `${fieldClassName} admin-user-upsert-field--long-label col-span-2` }}
										/>

										{/* اگر RHFCheckbox/RHFSwitch دارید بهتره؛ اینجا فقط نمونه */}
										<div className="col-span-2 flex gap-3 items-center mt-2">
											<label className="flex items-center gap-2">
												<input type="checkbox" {...form.register("is_active")} />
												فعال
											</label>
											{canEditStaff && (
												<label className="flex items-center gap-2">
													<input type="checkbox" {...form.register("is_staff")} />
													Staff
												</label>
											)}
										</div>
									</div>
								</Card>
								<div className="col-span-2 flex justify-end gap-2 mt-3">
									<BasicButton onClick={onClose}>انصراف</BasicButton>
									<BasicButton htmlType="submit" disabled={saving || !isDirty || !isValid} type="primary" loading={saving}>
										ذخیره
									</BasicButton>
								</div>
							</form>
						</FormProvider>
					)
			}
		</Modal>
	);
}
