// Single typed API client. UI components must not call fetch() directly.
import type {
  Appointment, SupportProfile, StaffProfile, StaffProfileInput,
  AdminOrg,
  AuditEvent,
  CheckIn,
  CheckInValues,
  ConsentState,
  ConsentVersion,
  DataRequest,
  Flag,
  JournalEntry,
  Me,
  Observation,
  PartnerContact,
  Purpose,
  Referral,
  ReferralIn,
  ReferralSummary,
  Reflections,
  Staff,
  SupportOptions,
  Theme,
  ThemeAnalysis,
  Timeline,
} from "./types";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: { "X-SAPA-CSRF": "1", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "network", "Tidak bisa terhubung. Periksa koneksi internetmu lalu coba lagi.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = data?.error;
    throw new ApiError(res.status, err?.code ?? "error", err?.message ?? "Terjadi kesalahan. Coba lagi.");
  }
  return data as T;
}

const get = <T>(p: string) => request<T>("GET", p);
const post = <T>(p: string, b?: unknown) => request<T>("POST", p, b ?? {});
const patch = <T>(p: string, b: unknown) => request<T>("PATCH", p, b);
const del = (p: string) => request<void>("DELETE", p);

export const api = {
  // auth
  demoLogin: (account: string) => post<Me>("/auth/demo-session", { account }),
  logout: () => post<void>("/auth/logout"),
  me: () => get<Me>("/me"),
  // consent & privacy
  consents: () => get<ConsentState[]>("/me/consents"),
  grantConsent: (purpose: Purpose) =>
    post<{ state: string; effect: string | null }>("/me/consents", { purpose, action: "grant" }),
  withdrawConsent: (purpose: Purpose) =>
    post<{ state: string; effect: string | null }>("/me/consents/withdraw", { purpose, action: "withdraw" }),
  exportData: () => post<Record<string, unknown>>("/me/data-export-requests"),
  requestDeletion: () => post<DataRequest>("/me/deletion-requests"),
  dataRequests: () => get<DataRequest[]>("/me/data-requests"),
  historyStats: () => get<{ checkins: number; journals: number; last_checkin_at: string | null }>("/me/history-stats"),
  // check-ins
  createCheckIn: (v: CheckInValues & { note?: string | null; client_request_id?: string }) =>
    post<CheckIn>("/check-ins", v),
  checkIns: (limit = 30) => get<CheckIn[]>(`/check-ins?limit=${limit}`),
  todayCheckIn: () => get<{ checkin: CheckIn | null; next_available_at: string }>("/check-ins/today"),
  updateCheckIn: (id: string, v: CheckInValues & { note?: string | null }) => patch<CheckIn>(`/check-ins/${id}`, v),
  deleteCheckIn: (id: string) => del(`/check-ins/${id}`),
  // journal
  journals: () => get<JournalEntry[]>("/journal-entries"),
  createJournal: (content: string) => post<JournalEntry>("/journal-entries", { content }),
  updateJournal: (id: string, content: string) => patch<JournalEntry>(`/journal-entries/${id}`, { content }),
  deleteJournal: (id: string) => del(`/journal-entries/${id}`),
  analyseJournal: (id: string) => post<ThemeAnalysis>(`/journal-entries/${id}/theme-analysis`),
  decideTheme: (id: string, status: "accepted" | "rejected") => patch<Theme>(`/journal-themes/${id}`, { status }),
  // timeline & reflections
  timeline: (kind: "all" | "checkin" | "journal", offset = 0) =>
    get<Timeline>(`/timeline?kind=${kind}&limit=20&offset=${offset}`),
  reflections: () => get<Reflections>("/reflections"),
  reflectionFeedback: (id: string, action: "dismiss" | "matches" | "does_not_match") =>
    post<Observation>(`/reflections/${id}/feedback`, { action }),
  visualReflection: () => post<unknown>("/visual-reflection"),
  appointments: () => get<Appointment[]>("/appointments"),
  supportProfiles: () => get<SupportProfile[]>("/support-profiles"),
  proposeAppointment: (id:string, starts_at:string) => post<Appointment>(`/referrals/${id}/appointment`, {starts_at,confirm_reviewed:true}),
  cancelAppointment: (id:string) => post<Appointment>(`/referrals/${id}/appointment/cancel`),
  staffProfile: () => get<StaffProfile>("/staff/profile"),
  updateStaffProfile: (b:StaffProfileInput) => patch<StaffProfile>("/staff/profile",b),
  staffAppointments: () => get<Appointment[]>("/staff/appointments"),
  decideAppointment: (id: string, action: "confirm" | "decline" | "cancel", updatedAt: string, location?: string) =>
    post<Appointment>(`/staff/referrals/${id}/appointment`, { action, expected_updated_at: updatedAt, location }),
  // referrals
  supportOptions: () => get<SupportOptions>("/support-options"),
  createReferral: (b: ReferralIn) => post<Referral>("/referrals", b),
  referrals: () => get<ReferralSummary[]>("/referrals"),
  referral: (id: string) => get<Referral>(`/referrals/${id}`),
  cancelReferral: (id: string) => post<Referral>(`/referrals/${id}/cancel`),
  // staff
  staffReferrals: (status?: string) => get<ReferralSummary[]>(`/staff/referrals${status ? `?status=${status}` : ""}`),
  staffReferral: (id: string) => get<Referral>(`/staff/referrals/${id}`),
  staffEvent: (id: string, to_status: string, note_category: string | null) =>
    post<Referral>(`/staff/referrals/${id}/events`, { to_status, note_category }),
  staffSummary: () =>
    get<{ open: number; total: number; by_status: Record<string, number | string>; notice: string }>("/staff/summary"),
  // admin
  flags: () => get<Flag[]>("/admin/feature-flags"),
  patchFlag: (key: string, b: { enabled: boolean; approval_reference?: string; approved_by?: string; review_date?: string }) =>
    patch<Flag>(`/admin/feature-flags/${key}`, b),
  orgs: () => get<AdminOrg[]>("/admin/organisations"),
  createOrg: (b: { name: string; kind: "school" | "puskesmas"; catchment_puskesmas_id?: string | null }) =>
    post<AdminOrg>("/admin/organisations", b),
  staff: () => get<Staff[]>("/admin/staff"),
  inviteStaff: (b: { handle: string; display_name: string; role: "counsellor" | "pkpr"; org_id: string }) =>
    post<Staff>("/admin/staff/invitations", b),
  setStaffStatus: (id: string, status: "active" | "disabled") => patch<Staff>(`/admin/staff/${id}`, { status }),
  audit: (action?: string) => get<AuditEvent[]>(`/admin/audit-events${action ? `?action=${encodeURIComponent(action)}` : ""}`),
  consentVersions: () => get<ConsentVersion[]>("/admin/consent-versions"),
  publishConsent: (purpose: Purpose, text: string) => post<ConsentVersion>("/admin/consent-versions", { purpose, text }),
  partnerContacts: () => get<PartnerContact[]>("/admin/partner-contacts"),
  addPartnerContact: (b: Partial<PartnerContact> & { kind: string; label: string }) =>
    post<PartnerContact>("/admin/partner-contacts", b),
  demoAdolescents: () =>
    get<{ id: string; display_name: string; age_band: string; guardian_status: string; status: string }[]>(
      "/admin/demo/adolescents",
    ),
  setGuardian: (id: string, status: "pending" | "confirmed" | "refused") =>
    post<unknown>(`/admin/demo/guardian-status/${id}`, { status }),
  metrics: () => get<Record<string, number | string>>("/admin/metrics"),
};
