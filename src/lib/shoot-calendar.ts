export type CrewRole =
  | "Lead Photographer"
  | "Candid Photographer"
  | "Cinematographer"
  | "Traditional Video"
  | "Drone Pilot"
  | "LED / Live Setup"
  | "Video Editor"
  | "Assistant";

export type ShootStatus = "Scheduled" | "Confirmed" | "Completed" | "Cancelled";
export type CrewPayStatus = "unpaid" | "partial" | "paid";

export interface CrewMember {
  id: string;
  name: string;
  role: CrewRole;
  phone: string;
  defaultRate: number;
  upiId: string;
  notes: string;
}

export interface CrewAssignment {
  id: string;
  crewId: string;
  crewName: string;
  role: CrewRole;
  phone: string;
  agreedFee: number;
  paidAmount: number;
  paymentStatus: CrewPayStatus;
  dutyNote: string;
}

export interface ShootDutyRecord {
  id: string;
  title: string;
  clientName: string;
  clientPhone: string;
  eventId: string;
  eventCode: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  venue: string;
  shootType: string;
  status: ShootStatus;
  assignments: CrewAssignment[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface LinkedStudioEvent {
  id: string;
  eventCode: string;
  eventName: string;
  clientName: string;
  phone: string;
  eventDate: string;
  eventType: string;
  location: string;
}

export const CREW_DIRECTORY_KEY = "studio_crew_directory_v1";
export const SHOOT_DUTY_PREFIX = "shoot_duty:";

export const CREW_ROLES: CrewRole[] = [
  "Lead Photographer",
  "Candid Photographer",
  "Cinematographer",
  "Traditional Video",
  "Drone Pilot",
  "LED / Live Setup",
  "Video Editor",
  "Assistant",
];

export const SHOOT_STATUSES: ShootStatus[] = [
  "Scheduled",
  "Confirmed",
  "Completed",
  "Cancelled",
];

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function formatIndianDate(iso?: string | null): string {
  if (!iso) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return iso;
  const mo = SHORT_MONTHS[Number(m[2]) - 1] || m[2];
  return `${m[3]} ${mo} ${m[1]}`;
}

export function normalizeWaPhone(phone?: string | null): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function buildMonthGrid(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1).getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  const mm = String(monthIndex + 1).padStart(2, "0");
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${mm}-${String(d).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function detectCrewDoubleBookings(
  shoots: ShootDutyRecord[]
): Record<string, string[]> {
  // Returns map of date -> list of double-booked crew names on that date
  const byDate = new Map<string, Map<string, { name: string; count: number }>>();

  for (const s of shoots) {
    if (s.status === "Cancelled" || !s.date) continue;
    if (!byDate.has(s.date)) byDate.set(s.date, new Map());
    const crewMap = byDate.get(s.date)!;

    const seenInThisShoot = new Set<string>();
    for (const a of s.assignments || []) {
      const key = (a.crewId || a.crewName || "").trim().toLowerCase();
      if (!key || seenInThisShoot.has(key)) continue;
      seenInThisShoot.add(key);
      const prev = crewMap.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        crewMap.set(key, { name: a.crewName, count: 1 });
      }
    }
  }

  const clashes: Record<string, string[]> = {};
  for (const [date, crewMap] of byDate.entries()) {
    const names: string[] = [];
    for (const entry of crewMap.values()) {
      if (entry.count > 1) names.push(entry.name);
    }
    if (names.length > 0) clashes[date] = names;
  }
  return clashes;
}