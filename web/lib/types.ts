// Mirrors backend/app/schemas.py. Keep in sync.
export type Role = "adolescent" | "counsellor" | "pkpr" | "admin";
export type Purpose =
  | "service"
  | "checkins"
  | "journal_storage"
  | "journal_nlp"
  | "visual_processing"
  | "referral_sharing";

export interface Org {
  id: string;
  name: string;
  kind: "school" | "puskesmas";
  is_synthetic: boolean;
}

export interface Capabilities {
  service: boolean;
  service_block_reason: string | null;
  checkins: boolean;
  journal: boolean;
  journal_nlp: string;
  pattern_reflection: string;
  visual_reflection: string;
  referral: boolean;
}

export interface Me {
  id: string;
  display_name: string;
  role: Role;
  age_band: "15-16" | "17" | "18-19" | null;
  guardian_status: "not_required" | "pending" | "confirmed" | "refused";
  is_synthetic: boolean;
  demo_mode: boolean;
  org: Org | null;
  capabilities: Capabilities | null;
}

export interface ConsentState {
  purpose: Purpose;
  state: string;
  current_version: number | null;
  text: string | null;
  required: boolean;
}

export const DOMAINS = ["sleep", "mood", "energy", "concentration", "interest", "social"] as const;
export type Domain = (typeof DOMAINS)[number];

export type CheckInValues = Partial<Record<Domain, number | null>>;

export interface CheckIn extends Record<Domain, number | null> {
  id: string;
  created_at: string;
  schema_version: number;
  note: string | null;
  source: "user_entry" | "synthetic_seed";
  is_synthetic: boolean;
}

export interface Theme {
  id: string;
  theme_key: string;
  theme_label: string;
  evidence_span: string;
  model_key: string;
  model_version: string;
  is_simulated: boolean;
  status: "pending" | "accepted" | "rejected";
}

export interface JournalEntry {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  visibility: string;
  is_synthetic: boolean;
  themes: Theme[];
}

export interface ThemeAnalysis {
  status: "ok" | "unavailable";
  is_simulated: boolean;
  message: string;
  themes: Theme[];
}

export interface TimelineItem {
  kind: "checkin" | "journal";
  id: string;
  created_at: string;
  origin: "user_entry" | "synthetic_seed";
  checkin: CheckIn | null;
  journal_preview: string | null;
}

export interface Timeline {
  items: TimelineItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface Observation {
  id: string;
  model_version: string;
  window_start: string;
  window_end: string;
  dimensions: { key: Domain; label: string; direction: "lower" | "higher"; baseline_mean: number; recent_mean: number }[];
  message: string;
  uncertainty: string;
  is_simulated: boolean;
  status: string;
  user_feedback: string | null;
}

export interface Reflections {
  status: "ok" | "no_notable_change" | "insufficient_history" | "blocked" | "unavailable";
  reason: string | null;
  message: string;
  is_simulated: boolean;
  observations: Observation[];
  history: { checkins: number; usable?: number | null };
}

export interface SupportOption {
  org_id: string;
  recipient_kind: "school_counsellor" | "pkpr";
  label: string;
  description: string;
  is_synthetic: boolean;
  contact_verified: boolean;
  response_expectation: string | null;
  open_referral_id: string | null;
}

export interface SupportOptions {
  options: SupportOption[];
  real_delivery_enabled: boolean;
  notice: string;
}

export type ContactPreference = "di_sekolah" | "di_puskesmas" | "lewat_aplikasi" | "belum_tahu";

export interface ReferralIn {
  target_org_id: string;
  message?: string | null;
  contact_preference: ContactPreference;
  checkin_ids: string[];
  journal_ids: string[];
  confirm_reviewed: boolean;
}

export interface SharedItem {
  item_type: "contact_preference" | "message" | "checkin" | "journal";
  snapshot: Record<string, unknown>;
}

export interface ReferralEvent {
  actor_role: string;
  from_status: string | null;
  to_status: string;
  note_category: string | null;
  created_at: string;
}

export interface Referral {
  id: string;
  status: string;
  status_label: string;
  status_explanation: string;
  recipient_kind: string;
  target_org_name: string;
  requester_label: string;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
  consent_version: number;
  items: SharedItem[];
  events: ReferralEvent[];
  delivery_notice: string;
}

export interface ReferralSummary {
  id: string;
  status: string;
  status_label: string;
  recipient_kind: string;
  requester_label: string;
  is_synthetic: boolean;
  created_at: string;
  item_count: number;
}

export interface DataRequest {
  id: string;
  kind: "export" | "deletion";
  status: string;
  result_summary: Record<string, unknown>;
  created_at: string;
  completed_at: string | null;
}

export interface Flag {
  key: string;
  enabled: boolean;
  effective: boolean;
  legal_gated: boolean;
  hard_locked: boolean;
  description: string;
  approval_reference: string | null;
  approved_by: string | null;
  review_date: string | null;
  updated_at: string;
}

export interface AdminOrg {
  id: string;
  name: string;
  kind: "school" | "puskesmas";
  catchment_puskesmas_id: string | null;
  active: boolean;
  is_synthetic: boolean;
}

export interface Staff {
  id: string;
  handle: string;
  display_name: string;
  role: Role;
  org_id: string | null;
  status: string;
  is_synthetic: boolean;
}

export interface AuditEvent {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  object_type: string | null;
  object_ref: string | null;
  org_id: string | null;
  outcome: string;
  detail: string | null;
  created_at: string;
}

export interface ConsentVersion {
  id: string;
  purpose: Purpose;
  version: number;
  text: string;
  is_current: boolean;
  published_at: string;
}

export interface PartnerContact {
  id: string;
  org_id: string | null;
  kind: "referral_route" | "urgent_help";
  label: string;
  contact_route: string | null;
  service_hours: string | null;
  verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
}

export interface Appointment {
  referral_id: string;
  starts_at: string;
  updated_at: string;
  status: "pending" | "confirmed" | "declined" | "cancelled";
  location: string | null;
  organisation: string;
  requester_label: string | null;
}
export interface SupportProfile { org_id:string; label:string; service_hours:string|null; contact_verified:boolean; open_referral_id:string|null; staff:StaffProfile[] }

export interface StaffHours { day:number; start:string; end:string }
export interface StaffProfile { id:string; name:string; role:string; bio:string; location:string; phone:string; phone_is_placeholder:boolean; topics:string[]; availability:StaffHours[]; is_example:boolean }
export type StaffProfileInput=Pick<StaffProfile,"bio"|"location"|"topics"|"availability">;
