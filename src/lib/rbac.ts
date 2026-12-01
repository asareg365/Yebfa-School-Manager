export const SYSTEM_ROLES = [
  "super_admin", "school_owner", "administrator", "headteacher",
  "accountant", "bursar", "teacher", "librarian", "parent", "student",
] as const;

export type SystemRole = typeof SYSTEM_ROLES[number];

const DESIGNATION_ROLE_MAP: Record<string, SystemRole> = {
  "head teacher": "headteacher",
  headteacher: "headteacher",
  principal: "headteacher",
  administrator: "administrator",
  admin: "administrator",
  accountant: "accountant",
  bursar: "bursar",
  teacher: "teacher",
  librarian: "librarian",
};

export function roleFromDesignation(designation: string): SystemRole {
  return DESIGNATION_ROLE_MAP[designation.trim().toLowerCase()] || "teacher";
}

const ROUTE_ACCESS: Record<string, SystemRole[]> = {
  "/dashboard/staff": ["super_admin", "school_owner", "administrator"],
  "/dashboard/staff/profile": ["super_admin", "school_owner", "administrator", "headteacher", "accountant", "bursar", "teacher", "librarian"],
  "/dashboard/admissions": ["super_admin", "school_owner", "administrator"],
  "/dashboard/students": ["super_admin", "school_owner", "administrator", "headteacher", "teacher"],
  "/dashboard/students/accounts": ["super_admin", "school_owner", "administrator", "accountant", "bursar"],
  "/dashboard/parents": ["super_admin", "school_owner", "administrator"],
  "/dashboard/parent": ["parent", "student"],
  "/dashboard/finance/fees": ["super_admin", "school_owner", "accountant"],
  "/dashboard/finance/invoices": ["super_admin", "school_owner", "administrator", "accountant", "bursar"],
  "/dashboard/finance/payments": ["super_admin", "school_owner", "administrator", "accountant", "bursar"],
  "/dashboard/finance/expenses": ["super_admin", "school_owner", "accountant"],
  "/dashboard/finance/payroll": ["super_admin", "school_owner", "accountant"],
  "/dashboard/finance/p-and-l": ["super_admin", "school_owner", "accountant"],
  "/dashboard/attendance": ["super_admin", "school_owner", "administrator", "headteacher", "teacher"],
  "/dashboard/academic": ["super_admin", "school_owner", "administrator", "headteacher", "teacher"],
  "/dashboard/timetable": ["super_admin", "school_owner", "administrator", "headteacher", "teacher", "student", "parent"],
  "/dashboard/exams": ["super_admin", "school_owner", "administrator", "headteacher", "teacher"],
  "/dashboard/reports": ["super_admin", "school_owner", "administrator", "headteacher", "teacher"],
  "/dashboard/analytics": ["super_admin", "school_owner", "administrator", "headteacher"],
  "/dashboard/library": ["super_admin", "school_owner", "administrator", "librarian", "teacher", "student"],
  "/dashboard/logs": ["super_admin", "school_owner", "administrator"],
  "/dashboard/inventory": ["super_admin", "school_owner", "administrator"],
  "/dashboard/transport": ["super_admin", "school_owner", "administrator"],
  "/dashboard/hostels": ["super_admin", "school_owner", "administrator"],
  "/dashboard/settings": ["super_admin", "school_owner", "administrator"],
  "/dashboard/communication": ["super_admin", "school_owner", "administrator", "headteacher", "accountant", "bursar", "teacher", "librarian", "parent", "student"],
};

function normalizeStoredRole(role: string): string {
  const normalized = role.trim().toLowerCase().replace(/[ -]+/g, "_");
  if (normalized === "admin") return "administrator";
  if (normalized === "principal" || normalized === "head_teacher") return "headteacher";
  return normalized;
}

export function canAccessDashboardRoute(role: string, pathname: string): boolean {
  const normalizedRole = normalizeStoredRole(role || "");
  if (!normalizedRole || normalizedRole === "guest") return false;
  // Temporarily disable AI pages for every role, including platform and school owners.
  if (
    pathname === "/dashboard/ai-admin" ||
    pathname.startsWith("/dashboard/academic/ai-assistant") ||
    pathname.startsWith("/dashboard/academic/insights") ||
    pathname.startsWith("/dashboard/academic/behaviour") ||
    pathname.startsWith("/dashboard/finance/forecast")
  ) return false;
  if (normalizedRole === "super_admin" || normalizedRole === "school_owner") return true;
  const match = Object.entries(ROUTE_ACCESS)
    .sort(([a], [b]) => b.length - a.length)
    .find(([route]) => pathname === route || pathname.startsWith(route + "/"));
  if (match) return match[1].includes(normalizedRole as SystemRole);
  if (pathname === "/dashboard" || pathname === "/dashboard/") return !["parent", "student"].includes(normalizedRole);
  return false;
}
