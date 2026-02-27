/**
 * Application-wide constants — single source of truth for
 * status enums, role types, document categories, and config.
 */

// ─── Project Status ──────────────────────────────────────────
export const PROJECT_STATUSES = [
  "planning",
  "in_progress",
  "completed",
  "on_hold",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  in_progress: "In Progress",
  completed: "Completed",
  on_hold: "On Hold",
};

export const PROJECT_STATUS_COLORS: Record<ProjectStatus, string> = {
  planning: "bg-secondary text-secondary-foreground",
  in_progress: "bg-primary text-primary-foreground",
  completed: "bg-accent text-accent-foreground",
  on_hold: "bg-muted text-muted-foreground",
};

// ─── Room Types ──────────────────────────────────────────────
export const ROOM_TYPES = [
  "bedroom",
  "kitchen",
  "bathroom",
  "living",
  "dining",
  "balcony",
  "utility",
  "study",
  "foyer",
  "other",
] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  bedroom: "Bedroom",
  kitchen: "Kitchen",
  bathroom: "Bathroom",
  living: "Living Room",
  dining: "Dining Room",
  balcony: "Balcony",
  utility: "Utility",
  study: "Study",
  foyer: "Foyer",
  other: "Other",
};

// ─── Task Status (Kanban columns) ────────────────────────────
export const TASK_STATUSES = [
  "backlog",
  "todo",
  "in_progress",
  "review",
  "done",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "To Do",
  in_progress: "In Progress",
  review: "Review",
  done: "Done",
};

export const TASK_STATUS_COLORS: Record<TaskStatus, string> = {
  backlog: "bg-muted text-muted-foreground",
  todo: "bg-secondary text-secondary-foreground",
  in_progress: "bg-primary text-primary-foreground",
  review: "bg-accent text-accent-foreground",
  done: "bg-accent text-accent-foreground",
};

// ─── Task Priority ───────────────────────────────────────────
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const TASK_PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: "text-muted-foreground",
  medium: "text-primary",
  high: "text-destructive",
};

// ─── Payment Status ──────────────────────────────────────────
export const PAYMENT_STATUSES = ["pending", "partial", "paid"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Pending",
  partial: "Partial",
  paid: "Paid",
};

export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
  pending: "bg-destructive/10 text-destructive",
  partial: "bg-secondary text-secondary-foreground",
  paid: "bg-accent text-accent-foreground",
};

// ─── Document Types ──────────────────────────────────────────
export const DOC_TYPES = [
  "floor_plan",
  "3d_render",
  "quotation",
  "invoice",
  "receipt",
  "other",
] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  floor_plan: "Floor Plan",
  "3d_render": "3D Render",
  quotation: "Quotation",
  invoice: "Invoice",
  receipt: "Receipt",
  other: "Other",
};

// ─── Snag Status ─────────────────────────────────────────────
export const SNAG_STATUSES = ["open", "fixed", "verified"] as const;
export type SnagStatus = (typeof SNAG_STATUSES)[number];

export const SNAG_STATUS_LABELS: Record<SnagStatus, string> = {
  open: "Open",
  fixed: "Fixed",
  verified: "Verified",
};

export const SNAG_STATUS_COLORS: Record<SnagStatus, string> = {
  open: "bg-destructive/10 text-destructive",
  fixed: "bg-secondary text-secondary-foreground",
  verified: "bg-accent text-accent-foreground",
};

// ─── Share Roles ─────────────────────────────────────────────
export const SHARE_ROLES = ["viewer", "editor"] as const;
export type ShareRole = (typeof SHARE_ROLES)[number];

// ─── Activity Actions ────────────────────────────────────────
export const ACTIVITY_ACTIONS = [
  "created",
  "updated",
  "deleted",
  "shared",
  "paid",
  "status_changed",
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

// ─── File Upload Limits ──────────────────────────────────────
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
export const ACCEPTED_DOC_TYPES = [
  "application/pdf",
  ...ACCEPTED_IMAGE_TYPES,
];

// ─── Default Work Categories (suggestions) ───────────────────
export const DEFAULT_CATEGORIES = [
  { name: "Civil Work", color: "#8B7355" },
  { name: "Electrical", color: "#D4A843" },
  { name: "Plumbing", color: "#4A90D9" },
  { name: "Woodwork", color: "#A0522D" },
  { name: "Painting", color: "#9B59B6" },
  { name: "Flooring", color: "#E67E22" },
  { name: "False Ceiling", color: "#1ABC9C" },
  { name: "HVAC", color: "#3498DB" },
  { name: "Modular Kitchen", color: "#E74C3C" },
  { name: "Furniture", color: "#7C9A82" },
] as const;

/** Alias used by budget-actions */
export const DEFAULT_WORK_CATEGORIES = DEFAULT_CATEGORIES;

// ─── Combined CONFIG maps (label + color) ────────────────────
// Used by UI components for badge rendering & select options.
type ConfigEntry = { label: string; color: string };

function combineConfig<K extends string>(
  labels: Record<K, string>,
  colors: Record<K, string>,
): Record<K, ConfigEntry> {
  const result = {} as Record<K, ConfigEntry>;
  for (const key of Object.keys(labels) as K[]) {
    result[key] = { label: labels[key], color: colors[key] ?? "" };
  }
  return result;
}

export const PROJECT_STATUS_CONFIG = combineConfig(PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS);
export const ROOM_TYPE_CONFIG: Record<RoomType, ConfigEntry> = Object.fromEntries(
  ROOM_TYPES.map((t) => [t, { label: ROOM_TYPE_LABELS[t], color: "" }]),
) as Record<RoomType, ConfigEntry>;
export const TASK_STATUS_CONFIG = combineConfig(TASK_STATUS_LABELS, TASK_STATUS_COLORS);
export const TASK_PRIORITY_CONFIG = combineConfig(TASK_PRIORITY_LABELS, TASK_PRIORITY_COLORS);
export const PAYMENT_STATUS_CONFIG = combineConfig(PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS);
export const DOC_TYPE_CONFIG: Record<DocType, ConfigEntry> = Object.fromEntries(
  DOC_TYPES.map((t) => [t, { label: DOC_TYPE_LABELS[t], color: "" }]),
) as Record<DocType, ConfigEntry>;
export const SNAG_STATUS_CONFIG = combineConfig(SNAG_STATUS_LABELS, SNAG_STATUS_COLORS);

// ─── Share Role Labels ───────────────────────────────────────
export const SHARE_ROLE_LABELS: Record<ShareRole, string> = {
  viewer: "Viewer",
  editor: "Editor",
};

// ─── File Upload Limits (structured) ─────────────────────────
export const FILE_UPLOAD_LIMITS = {
  maxSize: MAX_FILE_SIZE,
  allowedTypes: ACCEPTED_DOC_TYPES,
};
