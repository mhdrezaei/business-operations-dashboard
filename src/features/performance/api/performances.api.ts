import type { Paginated } from "#src/api/types";
import { normalizeTrafficRecord } from "#src/features/performance/shared/services/traffic/traffic-premium";
import { request } from "#src/utils/request";

export type PerformanceContractServicePath = | "openapi"
  | "commercial"
  | "traffic"
  | "psp"
  | "shahkar"
  | "sms/client"
  | "sms/vendor"
  | "sms-commission"
  | "sales-agency/outbound"
  | "sales-agency/rep-management";

export type PerformanceServicePath = | "openapi"
  | "commercial"
  | "traffic"
  | "psp"
  | "shahkar"
  | "sms"
  | "sms-commission"
  | "sales-agency/outbound"
  | "sales-agency/rep-management";

export interface PerformanceListItem {
	id?: number
	company?: number | null
	company_id?: number | null
	service?: number | null
	service_id?: number | null
	company_name?: string | null
	service_name?: string | null
	sh_year?: number | null
	sh_month?: number | null
	operation_type?: string | null
	operator?: string | null
	language?: string | null
	location?: string | null
	company_type?: string | null
	sales_agent?: number | null
	sales_agent_id?: number | null
	sales_agent_name?: string | null
	value?: string | number | null
	new_customer_count?: string | number | null
	new_customer_income?: string | number | null
	value_receive?: string | number | null
	income?: string | number | null
	expense?: string | number | null
	profit?: string | number | null
	description?: string | null
	[key: string]: unknown
}

export interface PerformanceListQuery {
	page?: number
	page_size?: number
	search?: string
	service?: number
	company?: number
	sh_year?: number
	sh_month?: number
	ordering?: string
	gr_month_start_after?: string
	gr_month_start_before?: string
	operation_type?: string
	operator?: string
	language?: string
	sales_agent?: number
	location?: string
	company_type?: string
	is_official?: boolean
	customer_name?: string
	customer_nic?: number
	province_code?: string
	service_type?: number
}
export interface UnregisterdPerformanceListQuery {
	page?: number
	page_size?: number
	service_ids?: string
	company_ids?: string
	search?: string
	sh_year?: number
	sh_month?: number
	sh_years?: string
	sh_months?: string
	ordering?: string
	gr_month_start_after?: string
	gr_month_start_before?: string
	operation_type?: string
	operator?: string
	language?: string
	sales_agent?: number
	location?: string
	company_type?: string
	is_official?: boolean
	customer_name?: string
	customer_nic?: number
	province_code?: string
	service_type?: number
}
export interface PerformanceReportAvailability {
	service_id: number
	service_code: string
	overall_sms_performance: boolean
	period_type?: PerformanceReportPeriodType
	periods: string[]
	company_ids: number[]
	companies?: Array<{
		id: number
		name: string
	}>
}

export interface PerformanceReportListItem {
	id: number
	company_id: number
	service_id?: number | null
	service_code?: string | null
	service_name?: string | null
	sh_year: number
	sh_month: number
	fiscal_year?: number | null
	fiscal_month?: number | null
	/** Calendar year kept beside the fiscal one on fiscal operator-government rows. */
	sh_year_shamsi?: number | null
	value: number
	operation_type: string
	company_name: string
	company_type?: string | Record<string, string> | null
	is_official?: boolean | null
	income_financial: number
	expense_financial: number
	profit_financial: number
	income?: number | null
	expense?: number | null
	profit?: number | null
	income_tci?: number | null
	income_first_side?: number | null
	income_area?: number | null
	income_sales_agent?: number | null
	price?: number | null
	sales_agent_id?: number | null
	sales_agent_name?: string | null
	operator?: string | null
	language?: string | null
	created_by_user?: Record<string, unknown> | string | null
	updated_by_user?: Record<string, unknown> | string | null
	[key: string]: unknown
}

export interface PerformanceReportTotals {
	value: number
	income_financial: number
	expense_financial: number
	profit_financial: number
	income_tci?: number | null
	income_first_side?: number | null
	income_area?: number | null
	income_sales_agent?: number | null
	[key: string]: unknown
}

export interface PerformanceReportListResponse extends Paginated<PerformanceReportListItem> {
	totals?: PerformanceReportTotals | null
}

export type PerformanceReportPeriodType = "sh" | "fiscal";

export interface PerformanceReportQuery {
	service_id: number
	service_code: string
	sh_periods?: string
	fiscal_periods?: string
	company_ids?: string
	company_type?: string
	is_official?: boolean
	raw_values?: boolean
	default_conversion_ratio?: number
	by_company?: boolean
	by_month?: boolean
	by_operator?: boolean
	by_language?: boolean
	by_data_center?: boolean
	overall_sms_performance?: boolean
	page?: number
	page_size?: number
	total?: boolean
}

export type OperatorGovernmentMode = "operators" | "government";

export interface OperatorGovernmentReportQuery {
	service_id: number
	mode: OperatorGovernmentMode
	sh_periods?: string
	fiscal_periods?: string
	operators?: string
	languages?: string
	is_official?: boolean
	/** true = commission only, false = sms only, omitted = both. */
	sms_commission?: boolean
	by_month?: boolean
	by_operator?: boolean
	by_language?: boolean
	page?: number
	page_size?: number
	total?: boolean
}

export interface FinanceDepartmentChannel {
	operator?: string | null
	language?: string | null
	value?: number | string | null
	price?: number | string | null
	income_operator?: number | string | null
}

export interface FinanceDepartmentItem {
	service_id?: number | null
	service_code?: string | null
	company_id?: number | null
	company_name?: string | null
	company_type?: string | Record<string, string> | null
	sh_year?: number | null
	sh_month?: number | null
	fiscal_year?: number | null
	fiscal_month?: number | null
	is_official?: boolean | null
	total_value?: number | string | null
	price_government?: number | string | null
	price_profit?: number | string | null
	total_income_government?: number | string | null
	total_profit?: number | string | null
	channels?: FinanceDepartmentChannel[]
}

export interface FinanceDepartmentTotals {
	total_value?: number | string | null
	total_income_operator?: number | string | null
	total_income_government?: number | string | null
	total_profit?: number | string | null
	total_income?: number | string | null
}

export interface FinanceDepartmentResponse extends Paginated<FinanceDepartmentItem> {
	totals?: FinanceDepartmentTotals | null
}

/** `totals` is a list of per-service rows. */
export interface OperatorGovernmentResponse extends Paginated<PerformanceReportListItem> {
	totals?: PerformanceReportListItem[] | null
}

export interface PerformanceReportAvailabilityQuery {
	service_id: number
	period_type?: PerformanceReportPeriodType
	sh_periods?: string
	fiscal_periods?: string
	company_type?: string
	is_official?: boolean
	overall_sms_performance?: boolean
	by_company?: boolean
	by_month?: boolean
	by_operator?: boolean
	by_language?: boolean
}

export type PredictionSummaryPeriodMode = "shamsi_months" | "fiscal_months" | "shamsi_quarters" | "fiscal_quarters";

export interface PredictionSummarySelectedPeriod {
	year: number
	months?: number[]
	quarters?: number[]
}

export interface PredictionSummaryQuery {
	service_codes: string
	period_mode: PredictionSummaryPeriodMode
	periods: string
	total?: boolean
	default_conversion_ratio?: number
}

export interface PredictionSummaryPeriod {
	calendar_type?: string | null
	bucket_type?: string | null
	year?: number | string | null
	month?: number | string | null
	quarter?: number | string | null
	months_expanded?: Array<number | string | {
		sh_year?: number | string | null
		sh_month?: number | string | null
	}>
	performance?: Record<string, unknown> | null
	predictions?: Record<string, unknown> | null
	[key: string]: unknown
}

export interface PredictionSummaryService {
	service_id?: number | string | null
	service_code?: string | null
	period_mode?: PredictionSummaryPeriodMode | string | null
	periods?: PredictionSummaryPeriod[]
}

export interface PredictionSummaryResponse {
	services: PredictionSummaryService[]
}
export interface PerformanceContractListItem {
	id: number
	company: number | null
	service: number | null
	start_jy: number | null
	start_jm: number | null
	end_jy: number | null
	end_jm: number | null
	contract_openapi_details?: {
		contract_model?: string | null
		package_model?: {
			mode?: string | null
			tiers?: Array<Record<string, unknown>>
		} | null
	} | null
	has_new_customer_rate?: boolean | null
	new_customer_calculation_type?: string | null
	new_customer_tiers?: Array<Record<string, unknown>> | null
	agent?: number | null
	sales_agent?: number | null
	[key: string]: unknown
}

export interface PerformanceGapsResponse {
	company: {
		id: number
		name: string
	} | null
	company_type: string | null
	service: {
		id: number
		name: string
		code: string
	} | null
	allowed_jalali_range: {
		start_jy: number
		start_jm: number
		end_jy: number
		end_jm: number
	} | null
	contract_months_by_year: Record<string, number[]>
	contract_gregorian_ranges: Array<{
		start_jy: number
		start_jm: number
		end_jy: number
		end_jm: number
		start_date: string
		end_date_exclusive: string
	}>
	performance_months_by_year: Record<string, number[]>
	performance_gregorian_ranges: Array<{
		start_jy: number
		start_jm: number
		end_jy: number
		end_jm: number
		start_date: string
		end_date_exclusive: string
	}>
	missing_months_by_year: Record<string, number[]>
	missing_gregorian_ranges: Array<{
		start_jy: number
		start_jm: number
		end_jy: number
		end_jm: number
		start_date: string
		end_date_exclusive: string
	}>
	contract_source: string | null
}

export interface MonthlyContractStatusResponse {
	service: {
		id: number
		code: string
		name: string
	} | null
	company: {
		id: number
		name: string
	} | null
	period: {
		year: number
		month: number
	}
	has_contract: boolean
	base_contract_id: number | null
	used_addendum: boolean
	source?: "addendum" | "base_contract" | string
	openapi?: {
		contract_model: string | null
	} | null
	shahkar?: {
		has_new_customer_rate: boolean
	} | null
	traffic?: {
		has_county_contract: boolean
		location_units?: Record<string, string>
	} | null
}

export interface SmsCommissionAgentDto {
	id: number
	name: string
	company: number
	created_at: string
	updated_at: string
}

interface UpsertPerformanceParams {
	service: PerformanceServicePath
	companyId: number
	year: number
	month: number
	payload: Record<string, unknown>
	searchParams?: Record<string, string | number | boolean | null | undefined>
	suppressErrorNotification?: boolean
}

interface UploadPerformanceFileParams {
	service: PerformanceServicePath
	files: Record<string, File>
	extraFields?: Record<string, string | number | boolean | null | undefined>
	searchParams?: Record<string, string | number | boolean | null | undefined>
	suppressErrorNotification?: boolean
}

interface UploadTrafficExcelImportParams {
	file: File
	searchParams: {
		sh_year: number
		sh_month: number
		company_type: string
	}
	suppressErrorNotification?: boolean
}

interface UpdateTrafficExcelImportParams {
	serviceId: number
	file: File
	searchParams: {
		sh_year: number
		sh_month: number
		company_type: string
	}
	suppressErrorNotification?: boolean
}

export interface TrafficExcelImportResponse {
	total_rows_in_file: number
	filled_rows: number
	created: number
	skipped_empty: number
	rejected: number
	rejected_by_reason: Record<string, number>
	rejected_items: Array<{
		row_no: number
		company_name: string
		reason: string
		details: Record<string, unknown>
	}>
}

export interface TrafficExcelUpdateResponse {
	total_rows_in_file: number
	filled_rows: number
	updated: number
	skipped_empty: number
	rejected: number
	rejected_by_reason: Record<string, number>
	rejected_items: Array<{
		row_no: number
		company_name: string
		reason: string
		details: Record<string, unknown>
	}>
}

export type SmsGatewayImportStatus = "will_create" | "will_update" | "no_contract" | "unmapped" | string;

export interface SmsGatewayImportOperator {
	operator: "MCI" | "IRANCELL" | "OTHER" | string
	language: "FA" | "EN" | string
	value: number
}

export type SmsGatewayImportJobStatus = "PENDING" | "RUNNING" | "SUCCESS" | "FAILED";

export interface SmsGatewayManualImportResponse {
	sh_year: number
	sh_month: number
	confirmed: boolean
	queued?: boolean
	job_id?: number
	items: Array<{
		status: SmsGatewayImportStatus
		gateway_customer_name: string
		company_id: number | null
		company_name: string | null
		company_type: string | null
		service: string | null
		operators: SmsGatewayImportOperator[]
	}>
	summary: Record<string, number>
}

export interface SmsGatewayImportJob {
	status: SmsGatewayImportJobStatus
	summary?: Record<string, number>
	error?: string | null
}

export interface SmsGatewayImportHistoryItem {
	id?: number
	job_id?: number
	sh_year?: number
	sh_month?: number
	requested_by?: string | { username?: string, full_name?: string, name?: string } | null
	requested_by_username?: string | null
	created_at?: string
	started_at?: string | null
	finished_at?: string | null
	status?: string
	error?: string | null
	confirmed?: boolean
	summary?: Record<string, number>
	[key: string]: unknown
}

function buildContractsPath(service: PerformanceContractServicePath) {
	return `contracts/${service}/`;
}

function buildPerformancePath(service: PerformanceServicePath, companyId: number, year: number, month: number) {
	return `performances/${service}/${companyId}-${year}-${month}/`;
}

function buildPerformanceByIdPath(service: PerformanceServicePath, id: number) {
	return `performances/${service}/${id}/`;
}

function buildPerformanceSmsCommissionPath(companyId: number, salesAgentId: number, year: number, month: number) {
	return `performances/sms-commission/${companyId}-${salesAgentId}-${year}-${month}/`;
}

function compactSearchParams(params: Record<string, unknown>) {
	const output: Record<string, string> = {};
	Object.entries(params).forEach(([key, value]) => {
		if (value == null || value === "")
			return;
		output[key] = String(value);
	});
	return output;
}

export function fetchPerformanceGaps({
	serviceId,
	companyId,
	companyType,
}: {
	serviceId: number
	companyId?: number | null
	companyType?: string | null
}) {
	return request
		.get("performances/gaps/", {
			searchParams: compactSearchParams({
				service_id: serviceId,
				company_id: companyId,
				company_type: companyType,
			}),
		})
		.json<PerformanceGapsResponse>();
}

export function fetchMonthlyContractStatus({
	serviceId,
	companyId,
	companyType,
	year,
	month,
}: {
	serviceId: number
	companyId: number
	companyType?: string | null
	year: number
	month: number
}) {
	return request
		.get("contracts/monthly-status/", {
			searchParams: compactSearchParams({
				service_id: serviceId,
				company_id: companyId,
				company_type: companyType,
				year,
				month,
			}),
		})
		.json<MonthlyContractStatusResponse>();
}

export function fetchPerformanceContracts(service: PerformanceContractServicePath, serviceId: number, companyId: number, companyType?: string | null) {
	return request
		.get(buildContractsPath(service), {
			searchParams: compactSearchParams({
				service: serviceId,
				company: companyId,
				company_type: companyType,
			}),
		})
		.json<Paginated<PerformanceContractListItem>>();
}

export function fetchPerformanceList(service: PerformanceServicePath, params: PerformanceListQuery) {
	return request
		.get(`performances/${service}/`, {
			searchParams: compactSearchParams(params as Record<string, unknown>),
		})
		.json<Paginated<PerformanceListItem>>()
		.then(page => (service === "traffic" ? { ...page, results: page.results.map(normalizeTrafficRecord) } : page));
}

export function fetchPerformanceDetail(service: PerformanceServicePath, id: number) {
	return request
		.get(buildPerformanceByIdPath(service, id))
		.json<Record<string, unknown>>()
		.then(detail => (service === "traffic" ? normalizeTrafficRecord(detail) : detail));
}

export function updatePerformanceById(service: PerformanceServicePath, id: number, payload: Record<string, unknown>) {
	return request
		.put(buildPerformanceByIdPath(service, id), { json: payload })
		.json<Record<string, unknown>>();
}

export function updatePerformanceByComposite(
	service: PerformanceServicePath,
	companyId: number,
	year: number,
	month: number,
	payload: Record<string, unknown>,
	companyType?: string | null,
) {
	return request
		.put(buildPerformancePath(service, companyId, year, month), {
			json: payload,
			searchParams: compactSearchParams({ company_type: companyType }),
		})
		.json<Record<string, unknown>>();
}

export function updateSmsCommissionPerformanceByComposite(
	companyId: number,
	salesAgentId: number,
	year: number,
	month: number,
	payload: Record<string, unknown>,
) {
	return request
		.put(buildPerformanceSmsCommissionPath(companyId, salesAgentId, year, month), {
			json: payload,
		})
		.json<Record<string, unknown>>();
}

export function deletePerformanceById(service: PerformanceServicePath, id: number) {
	return request
		.delete(buildPerformanceByIdPath(service, id))
		.json<Record<string, unknown>>();
}

export function deletePerformanceByComposite(service: PerformanceServicePath, companyId: number, year: number, month: number, companyType?: string | null) {
	return request
		.delete(buildPerformancePath(service, companyId, year, month), {
			searchParams: compactSearchParams({ company_type: companyType }),
		})
		.json<Record<string, unknown>>();
}

export function deleteSmsCommissionPerformanceByComposite(
	companyId: number,
	salesAgentId: number,
	year: number,
	month: number,
) {
	return request
		.delete(buildPerformanceSmsCommissionPath(companyId, salesAgentId, year, month))
		.json<Record<string, unknown>>();
}

export function upsertPerformance({
	service,
	// companyId,
	// year,
	// month,
	payload,
	suppressErrorNotification,
	// searchParams,
}: UpsertPerformanceParams) {
	return request
		// .post(buildPerformancePath(service, companyId, year, month), {
		.post(`performances/${service}/`, {
			// searchParams: compactSearchParams(searchParams ?? {}),
			json: payload,
			suppressErrorNotification,
		})
		.json<any>();
}

export function uploadPerformanceFiles({
	service,
	files,
	extraFields,
	searchParams,
	suppressErrorNotification,
}: UploadPerformanceFileParams) {
	const body = new FormData();

	Object.entries(files).forEach(([field, file]) => {
		body.append(field, file);
	});

	Object.entries(extraFields ?? {}).forEach(([field, value]) => {
		if (value == null || value === "")
			return;
		body.append(field, String(value));
	});

	return request
		.post(`performances/${service}/`, {
			searchParams: compactSearchParams(searchParams ?? {}),
			body,
			suppressErrorNotification,
		})
		.json<any>();
}

export type CommercialExcelImportKind = "serviceTypes" | "provinces" | "monthly";

const COMMERCIAL_EXCEL_IMPORT_PATHS: Record<CommercialExcelImportKind, string> = {
	serviceTypes: "performances/commercial/service-types/excel-import/",
	provinces: "performances/commercial/provinces/excel-import/",
	monthly: "performances/commercial/excel-import/",
};

export function uploadCommercialExcelImport(kind: CommercialExcelImportKind, file: File) {
	const body = new FormData();
	body.append("file", file);

	return request.post(COMMERCIAL_EXCEL_IMPORT_PATHS[kind], { body }).json<unknown>();
}

export function uploadTrafficExcelImport({
	file,
	searchParams,
	suppressErrorNotification,
}: UploadTrafficExcelImportParams) {
	const body = new FormData();
	body.append("file", file);

	return request
		.post("performances/traffic/excel-import/", {
			searchParams: compactSearchParams(searchParams),
			body,
			suppressErrorNotification,
		})
		.json<TrafficExcelImportResponse>();
}

export function updateTrafficExcelImport({
	serviceId,
	file,
	searchParams,
	suppressErrorNotification,
}: UpdateTrafficExcelImportParams) {
	const body = new FormData();
	body.append("service_id", String(serviceId));
	body.append("file", file);
	body.append("sh_year", String(searchParams.sh_year));
	body.append("sh_month", String(searchParams.sh_month));
	body.append("company_type", searchParams.company_type);

	return request
		.put("performances/traffic/excel-update-import/", {
			body,
			suppressErrorNotification,
		})
		.json<TrafficExcelUpdateResponse>();
}

export async function downloadTrafficUpdateTemplate({
	serviceId,
	sh_year,
	sh_month,
	company_type,
}: {
	serviceId: number
	sh_year: number
	sh_month: number
	company_type: string
}) {
	const blob = await request
		.put("performances/traffic/excel-update-template/", {
			searchParams: compactSearchParams({
				service_id: serviceId,
				sh_year,
				sh_month,
				company_type,
			}),
			json: null,
		})
		.blob();

	return blob;
}

export async function downloadPerformanceTemplate(
	service: "traffic" | "commercial",
	params: Record<string, string | number | boolean | null | undefined>,
) {
	const path = service === "traffic"
		? "performances/traffic/excel-template/"
		: `performances/${service}/template/`;

	const blob = await request
		.get(path, {
			searchParams: compactSearchParams(params),
		})
		.blob();

	return blob;
}

export function fetchSmsCommissionAgents() {
	return request
		.get("contracts/sms-commission/agents/", {
			searchParams: {
				page_size: 1000,
			},
		})
		.json<Paginated<SmsCommissionAgentDto>>();
}

export function importSmsGatewayPerformance(shYear: number, shMonth: number, confirmed: boolean, selected?: number[]) {
	return request
		.post("sms-gateway/manual-import/", {
			json: { sh_year: shYear, sh_month: shMonth, confirm: confirmed, ...(selected && { selected }) },
		})
		.json<SmsGatewayManualImportResponse>();
}

export function fetchSmsGatewayImportStatus(jobId: number) {
	return request.get(`sms-gateway/manual-import/status/${jobId}/`).json<SmsGatewayImportJob>();
}

export function fetchSmsGatewayImportHistory() {
	return request
		.get("sms-gateway/manual-import/jobs/", { searchParams: { limit: "20" } })
		.json<{ jobs?: SmsGatewayImportHistoryItem[] }>();
}

export function fetchUnregisteredPerformanceList(params: UnregisterdPerformanceListQuery) {
	return request
		.get("performances/report/missing-contract-performances/", {
			searchParams: compactSearchParams(params as Record<string, unknown>),
		})
		.json<Paginated<PerformanceListItem>>();
}

export function fetchPerformanceReportAvailability(params: PerformanceReportAvailabilityQuery) {
	return request
		.get("performances/report/availability/", {
			searchParams: compactSearchParams(params as unknown as Record<string, unknown>),
		})
		.json<PerformanceReportAvailability>();
}

export function fetchPerformanceReport(params: PerformanceReportQuery) {
	return request
		.get("performances/report/", {
			searchParams: compactSearchParams(params as unknown as Record<string, unknown>),
		})
		.json<PerformanceReportListResponse>()
		.then(report => (params.service_code === "traffic"
			? { ...report, results: report.results.map(normalizeTrafficRecord), totals: normalizeTrafficRecord(report.totals) }
			: report));
}

export function fetchPerformanceReportFinanceDepartment(params: PerformanceReportQuery) {
	return request
		.get("performances/report/finance-department/", {
			searchParams: compactSearchParams(params as unknown as Record<string, unknown>),
		})
		.json<FinanceDepartmentResponse>();
}

export function fetchOperatorGovernmentReport(params: OperatorGovernmentReportQuery) {
	return request
		.get("performances/report/operator-government-report/", {
			searchParams: compactSearchParams(params as unknown as Record<string, unknown>),
		})
		.json<OperatorGovernmentResponse>();
}

export function fetchPredictionPerformanceSummary(params: PredictionSummaryQuery) {
	return request
		.get("performances/report/predictions-performance-summary/", {
			searchParams: compactSearchParams(params as unknown as Record<string, unknown>),
		})
		.json<PredictionSummaryResponse>()
		.then(summary => ({
			...summary,
			services: summary.services.map(service => (String(service.service_code).toLowerCase() === "traffic" ? normalizeTrafficRecord(service) : service)),
		}));
}

export interface SmsGatewayTrafficReportItem {
	company_id: number
	company_name: string
	gateway_customer_name: string
	total: number
	operators: Array<{
		operator: string
		total: number
		statuses: Array<{ delivery_status: string, total_count: number }>
	}>
}

export type SmsGatewayJobStatus = "PENDING" | "RUNNING" | "SUCCESS" | "FAILED";

export interface SmsGatewayTrafficReportResult {
	job_id: number
	status: SmsGatewayJobStatus
	error?: string | null
	started_at?: string | null
	finished_at?: string | null
	count?: number
	grand_total?: number
	operator_totals?: Array<{ operator: string, total: number }>
	status_totals?: Array<{ delivery_status: string, total_count: number }>
	results?: SmsGatewayTrafficReportItem[]
}

export interface SmsGatewayTrafficReportFilters {
	date_from?: string
	date_to?: string
	company_id?: number
	operator?: string
	delivery_status_id?: number
}

export interface SmsGatewayDeliveryStatus {
	id: number
	value: string
}

export interface SmsGatewayTrafficReportPagination {
	page?: number
	pageSize?: number
}

function trafficReportPageParams({ page, pageSize }: SmsGatewayTrafficReportPagination) {
	return { page: page ?? 1, page_size: pageSize ?? 20 };
}

export function createSmsGatewayTrafficReport(filters: SmsGatewayTrafficReportFilters) {
	return request.post("sms-gateway/traffic-report/", {
		json: filters,
		suppressErrorNotification: true,
	}).json<SmsGatewayTrafficReportResult>();
}

export function fetchSmsGatewayTrafficReport(pagination: SmsGatewayTrafficReportPagination = {}) {
	return request
		.get("sms-gateway/traffic-report/", { searchParams: trafficReportPageParams(pagination), suppressErrorNotification: true })
		.json<SmsGatewayTrafficReportResult>();
}

export function fetchSmsGatewayTrafficReportStatus(jobId: number, pagination: SmsGatewayTrafficReportPagination = {}) {
	return request
		.get(`sms-gateway/traffic-report/status/${jobId}/`, { searchParams: trafficReportPageParams(pagination), suppressErrorNotification: true })
		.json<SmsGatewayTrafficReportResult>();
}

export function fetchSmsGatewayDeliveryStatuses() {
	return request.get("sms-gateway/delivery-statuses/").json<SmsGatewayDeliveryStatus[]>();
}

export type SmsOperatorCode = "MCI" | "IRANCELL" | "RIGHTEL";

export interface SmsOperatorInvoice {
	id: number
	sh_year: number
	sh_month: number
	operator: SmsOperatorCode
	fa_count: number
	en_count: number
	fa_cost: number
	en_cost: number
	created_at?: string
	updated_at?: string
	created_by?: number
	updated_by?: number
}

export type SmsOperatorInvoicePayload = Omit<SmsOperatorInvoice, "id" | "created_at" | "updated_at" | "created_by" | "updated_by">;

export function fetchSmsOperatorInvoices() {
	return request.get("sms-gateway/operator-invoices/").json<SmsOperatorInvoice[]>();
}

export function createSmsOperatorInvoice(payload: SmsOperatorInvoicePayload) {
	return request.post("sms-gateway/operator-invoices/", {
		json: payload,
		suppressErrorNotification: true,
	}).json<SmsOperatorInvoice>();
}

export function updateSmsOperatorInvoice(id: number, payload: SmsOperatorInvoicePayload) {
	return request.patch(`sms-gateway/operator-invoices/${id}/`, {
		json: payload,
		suppressErrorNotification: true,
	}).json<SmsOperatorInvoice>();
}

export function deleteSmsOperatorInvoice(id: number) {
	return request.delete(`sms-gateway/operator-invoices/${id}/`, { suppressErrorNotification: true });
}

export interface SmsOperatorInvoiceMonthlyReport {
	job_id: number
	status: SmsGatewayJobStatus
	error?: string | null
	sh_year: number
	sh_month: number
	started_at?: string
	finished_at?: string
	rows?: Array<{
		language: "FA" | "EN" | string
		operator: SmsOperatorCode
		gateway_total: number
		internal_system_cost: number
		internal_system_total: number
		manual_invoice: { cost: number | null, count: number | null, message?: string, invoice_registered: boolean }
	}>
	operator_totals?: Array<{
		operator: SmsOperatorCode
		gateway_total: number
		manual_invoice: { cost: number | null, count: number | null, invoice_registered: boolean }
		internal_system: { cost: number, total: number }
	}>
}

export function createSmsOperatorInvoiceMonthlyReport(sh_year: number, sh_month: number) {
	return request.post("sms-gateway/operator-invoices/monthly-report/", {
		json: { sh_year, sh_month },
		suppressErrorNotification: true,
	}).json<SmsOperatorInvoiceMonthlyReport>();
}

export function fetchLatestSmsOperatorInvoiceMonthlyReport() {
	return request.get("sms-gateway/operator-invoices/monthly-report/", { suppressErrorNotification: true }).json<SmsOperatorInvoiceMonthlyReport>();
}

export function fetchSmsOperatorInvoiceMonthlyReportStatus(jobId: number) {
	return request.get(`sms-gateway/operator-invoices/monthly-report/status/${jobId}/`, { suppressErrorNotification: true }).json<SmsOperatorInvoiceMonthlyReport>();
}
