import type { CompanyTypeOption, CrudAction, DomainPermissionAction, UserInfoType } from "#src/api/user/types";
import type { AdminCapability } from "#src/utils/access-policy";
import { useUserStore } from "#src/store";
import { isString } from "#src/utils";
import {
	getPermittedCompanyTypesForDomain,
	getPermittedServiceCodesForDomain,
	getPermittedServiceIdsForDomain,
	getPermittedTrafficCompanyTypesForDomain,
	hasAdminAccess,
	hasAdminCapability,
	hasAdminSectionAction,
	hasDomainPermissionForServices,
	isFullAdmin as isFullAdminUser,
	normalizeAccessKey,
} from "#src/utils/access-policy";

import { useCallback, useContext, useMemo } from "react";
import { UNSAFE_RouteContext } from "react-router";
import { useShallow } from "zustand/react/shallow";
import { accessControlCodes, AccessControlRoles } from "./constants";

export * from "./constants";

const EMPTY_SERVICES: NonNullable<UserInfoType["services"]> = [];
const EMPTY_DOMAINS: NonNullable<UserInfoType["domains"]> = [];
const EMPTY_CARDS: NonNullable<UserInfoType["company_visible_cards"]> = [];

/**
 * @fa تشخیص مجوز
 * @en Access judgment
 */
export function useAccess() {
	// Read the matched route from RouteContext rather than useMatches() so cached KeepAlive
	// pages do not re-render on unrelated navigations or evaluate another route's permissions.
	const routeContext = useContext(UNSAFE_RouteContext);
	const matches = routeContext?.matches;
	const currentRoute = matches?.[matches.length - 1];
	const routePermissions = (currentRoute?.route as { handle?: { permissions?: string[] } } | undefined)?.handle?.permissions;

	const {
		roles: userRoles,
		services: rawUserServices,
		domains: rawUserDomains,
		company_visible_cards: rawCompanyVisibleCards,
		portal_viewer: portalViewer,
		role,
		admin_role,
		is_superuser,
		is_staff,
		is_service_admin,
		admin_sections,
		admin_section_actions,
		can_manage_users,
		can_manage_roles,
		deputy_permissions,
	} = useUserStore(
		useShallow(state => ({
			roles: state.roles,
			services: state.services,
			domains: state.domains,
			company_visible_cards: state.company_visible_cards,
			portal_viewer: state.portal_viewer,
			role: state.role,
			admin_role: state.admin_role,
			is_superuser: state.is_superuser,
			is_staff: state.is_staff,
			is_service_admin: state.is_service_admin,
			admin_sections: state.admin_sections,
			admin_section_actions: state.admin_section_actions,
			can_manage_users: state.can_manage_users,
			can_manage_roles: state.can_manage_roles,
			deputy_permissions: state.deputy_permissions,
		})),
	);

	const userServices = rawUserServices ?? EMPTY_SERVICES;
	const userDomains = rawUserDomains ?? EMPTY_DOMAINS;
	const companyVisibleCards = rawCompanyVisibleCards ?? EMPTY_CARDS;

	const userAccessState = useMemo(() => ({
		role,
		admin_role,
		is_superuser,
		is_staff,
		is_service_admin,
		admin_sections,
		admin_section_actions,
		can_manage_users,
		can_manage_roles,
		deputy_permissions,
	}), [
		role,
		admin_role,
		is_superuser,
		is_staff,
		is_service_admin,
		admin_sections,
		admin_section_actions,
		can_manage_users,
		can_manage_roles,
		deputy_permissions,
	]);

	const isDomainAllowed = useCallback((domain?: string) => {
		const normalizedDomain = normalizeAccessKey(domain);
		if (!normalizedDomain) {
			return false;
		}
		if (Array.isArray(userDomains) && userDomains.length > 0) {
			return userDomains.map(normalizeAccessKey).includes(normalizedDomain);
		}
		return true;
	}, [userDomains]);

	/**
	 * @fa بررسی دسترسی مسیر فعلی بر اساس کد مجوز
	 * @en Determine whether the current route has a specified permission based on permission codes
	 */
	const hasAccessByCodes = useCallback((permission?: string | Array<string>) => {
		if (!permission)
			return false;
		if (!routePermissions) {
			return false;
		}
		permission = isString(permission) ? [permission] : permission;
		permission = permission.map(item => item.toLowerCase());
		if (import.meta.env.DEV) {
			for (const code of permission) {
				if (!Object.values(accessControlCodes).includes(code)) {
					console.warn(`[hasAccessByCodes]: '${code}' is not a valid permission code`);
				}
			}
		}
		const isAuth = routePermissions.some(item => permission.includes(item.toLowerCase()));
		return isAuth;
	}, [routePermissions]);

	/**
	 * @fa تشخیص دسترسی کاربر بر اساس نقش
	 * @en Determine whether the current user has a specified permission based on roles
	 */
	const hasAccessByRoles = useCallback((roles?: string | Array<string>) => {
		if (!roles || !userRoles) {
			return false;
		}
		roles = isString(roles) ? [roles] : roles;
		roles = roles.map(item => item.toLowerCase());
		if (import.meta.env.DEV) {
			for (const roleItem of roles) {
				if (!Object.values(AccessControlRoles).includes(roleItem)) {
					console.warn(`[hasAccessByRoles]: '${roleItem}' is not a valid role`);
				}
			}
		}
		const isAuth = userRoles.some(item => roles.includes(item.toLowerCase()));
		return isAuth;
	}, [userRoles]);

	const hasDomainPermission = useCallback((
		domain?: string,
		action: DomainPermissionAction = "view",
		serviceCode?: string,
		trafficCompanyType?: string | null,
	) => {
		if (!isDomainAllowed(domain)) {
			return false;
		}
		return hasDomainPermissionForServices(userServices, domain, action, {
			serviceCode,
			trafficCompanyType,
		});
	}, [isDomainAllowed, userServices]);

	const hasDomainPermissionByServiceId = useCallback((
		domain?: string,
		action: DomainPermissionAction = "view",
		serviceId?: number | null,
		trafficCompanyType?: string | null,
	) => {
		if (!isDomainAllowed(domain)) {
			return false;
		}
		if (serviceId == null) {
			return hasDomainPermission(domain, action, undefined, trafficCompanyType);
		}
		return hasDomainPermissionForServices(userServices, domain, action, {
			serviceId,
			trafficCompanyType,
		});
	}, [hasDomainPermission, isDomainAllowed, userServices]);

	const getPermittedServiceIds = useCallback((
		domain?: string,
		action: DomainPermissionAction = "view",
	) => {
		if (!isDomainAllowed(domain)) {
			return [];
		}
		return getPermittedServiceIdsForDomain(userServices, domain, action);
	}, [isDomainAllowed, userServices]);

	const getPermittedServiceCodes = useCallback((
		domain?: string,
		action: DomainPermissionAction = "view",
	) => {
		if (!isDomainAllowed(domain)) {
			return [];
		}
		return getPermittedServiceCodesForDomain(userServices, domain, action);
	}, [isDomainAllowed, userServices]);

	const getPermittedTrafficCompanyTypes = useCallback((
		domain?: string,
		action: DomainPermissionAction = "view",
		serviceId?: number | null,
	) => {
		if (!isDomainAllowed(domain)) {
			return [];
		}
		return getPermittedTrafficCompanyTypesForDomain(userServices, domain, action, serviceId);
	}, [isDomainAllowed, userServices]);

	const getPermittedCompanyTypes = useCallback((
		domain?: string,
		action: DomainPermissionAction = "view",
		serviceId?: number | null,
	): CompanyTypeOption[] => {
		if (!isDomainAllowed(domain)) {
			return [];
		}
		return getPermittedCompanyTypesForDomain(userServices, domain, action, serviceId);
	}, [isDomainAllowed, userServices]);

	const hasAdminPanelAccess = useCallback((target: Parameters<typeof hasAdminAccess>[1]) => {
		return hasAdminAccess(userAccessState, target);
	}, [userAccessState]);

	const hasCompanyCardAccess = useCallback((cardCode?: string) => {
		const normalizedCardCode = normalizeAccessKey(cardCode);
		if (!normalizedCardCode) {
			return false;
		}
		const normalizedCards = companyVisibleCards.map(item => normalizeAccessKey(item));
		if (normalizedCards.includes("all")) {
			return true;
		}
		return normalizedCards.includes(normalizedCardCode);
	}, [companyVisibleCards]);

	const hasAdminUserCapability = useCallback((capability: AdminCapability) => {
		return hasAdminCapability(userAccessState, capability);
	}, [userAccessState]);

	const isPortalViewer = Boolean(portalViewer?.assigned);
	const isFullAdmin = useMemo(() => isFullAdminUser(userAccessState), [userAccessState]);

	/**
	 * @fa بررسی دسترسی به عمل خاص در بخش مدیریتی
	 * @en Check if user has a specific CRUD action within an admin section
	 * @example hasAdminAction("users", "create") // Can create users?
	 */
	const hasAdminAction = useCallback((
		target: Parameters<typeof hasAdminSectionAction>[1],
		action: CrudAction,
	) => {
		return hasAdminSectionAction(userAccessState, target, action);
	}, [userAccessState]);

	return useMemo(() => ({
		hasAccessByCodes,
		hasAccessByRoles,
		hasDomainPermission,
		hasDomainPermissionByServiceId,
		getPermittedServiceIds,
		getPermittedServiceCodes,
		getPermittedCompanyTypes,
		getPermittedTrafficCompanyTypes,
		hasCompanyCardAccess,
		hasAdminPanelAccess,
		hasAdminAction,
		hasAdminUserCapability,
		isPortalViewer,
		isFullAdmin,
	}), [
		hasAccessByCodes,
		hasAccessByRoles,
		hasDomainPermission,
		hasDomainPermissionByServiceId,
		getPermittedServiceIds,
		getPermittedServiceCodes,
		getPermittedCompanyTypes,
		getPermittedTrafficCompanyTypes,
		hasCompanyCardAccess,
		hasAdminPanelAccess,
		hasAdminAction,
		hasAdminUserCapability,
		isPortalViewer,
		isFullAdmin,
	]);
}
