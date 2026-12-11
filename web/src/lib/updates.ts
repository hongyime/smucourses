export type FieldChange = { from: unknown; to: unknown };

export type ChangeType = "added" | "removed" | "changed";

export type CourseChange = {
  code: string;
  name: string;
  school: string;
  type: ChangeType;
  fields?: Record<string, FieldChange>;
};

export type SyncEntry = {
  date: string;
  totals: { added: number; removed: number; changed: number };
  changes: CourseChange[];
};

export type UpdatesHistory = {
  generatedAt: string;
  syncs: SyncEntry[];
};

export type CourseHistoryEntry = {
  date: string;
  type: ChangeType;
  fields?: Record<string, FieldChange>;
};

export const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  longName: "Long name",
  description: "Description",
  credits: "Credits",
  gradeMode: "Grade mode",
  component: "Component",
  consent: "Consent",
  dropConsent: "Drop consent",
  requisites: "Requisites",
  areas: "Areas",
  tracks: "Tracks",
  enrollment: "Enrollment",
  school: "School",
  schedules: "Sections",
};

export function historyFor(syncs: SyncEntry[], code: string): CourseHistoryEntry[] {
  const entries: CourseHistoryEntry[] = [];
  for (const sync of syncs) {
    const change = sync.changes.find((c) => c.code === code);
    if (change) {
      entries.push({ date: sync.date, type: change.type, fields: change.fields });
    }
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

export function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return "—";
    return value.map(formatValue).join(", ");
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.units === "number") return `${record.units} CU`;
    if (typeof record.id === "string" && Object.keys(record).every((k) => k === "id" || k === "name")) {
      return record.id;
    }
    const parts = Object.entries(record).map(([k, v]) => `${k}: ${formatValue(v)}`);
    return parts.length ? parts.join(" · ") : "—";
  }
  return String(value);
}
