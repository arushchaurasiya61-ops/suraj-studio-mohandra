"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Plus,
  Save,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  CREW_ROLES,
  MONTH_NAMES,
  SHOOT_STATUSES,
  SHORT_MONTHS,
  buildMonthGrid,
  detectCrewDoubleBookings,
  formatIndianDate,
  normalizeWaPhone,
  type CrewAssignment,
  type CrewMember,
  type CrewPayStatus,
  type CrewRole,
  type LinkedStudioEvent,
  type ShootDutyRecord,
  type ShootStatus,
} from "@/lib/shoot-calendar";

function IndianDatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (iso: string) => void;
}) {
  const parse = (v: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((v || "").trim());
    if (m) return { y: m[1], mo: m[2], d: m[3] };
    const now = new Date();
    return {
      y: String(now.getFullYear()),
      mo: String(now.getMonth() + 1).padStart(2, "0"),
      d: String(now.getDate()).padStart(2, "0"),
    };
  };

  const init = parse(value);
  const [day, setDay] = useState(init.d);
  const [month, setMonth] = useState(init.mo);
  const [year, setYear] = useState(init.y);

  useEffect(() => {
    const p = parse(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      setDay(p.d);
      setMonth(p.mo);
      setYear(p.y);
    }
  }, [value]);

  function emit(d: string, mo: string, y: string) {
    if (d && y.length === 4) {
      const clamped = String(Math.min(31, Math.max(1, Number(d) || 1))).padStart(2, "0");
      onChange(`${y}-${mo}-${clamped}`);
    }
  }

  return (
    <div className="grid grid-cols-[46px_1fr_60px] gap-1.5">
      <input
        type="text"
        inputMode="numeric"
        maxLength={2}
        value={day}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, 2);
          setDay(clean);
          emit(clean, month, year);
        }}
        placeholder="DD"
        className="w-full text-center bg-black/60 border border-white/15 rounded-lg px-1 py-1.5 text-xs text-white"
      />
      <select
        value={month}
        onChange={(e) => {
          setMonth(e.target.value);
          emit(day, e.target.value, year);
        }}
        className="w-full bg-black/60 border border-white/15 rounded-lg px-1.5 py-1.5 text-xs text-white"
      >
        {SHORT_MONTHS.map((label, i) => {
          const v = String(i + 1).padStart(2, "0");
          return (
            <option key={v} value={v}>
              {label}
            </option>
          );
        })}
      </select>
      <input
        type="text"
        inputMode="numeric"
        maxLength={4}
        value={year}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, 4);
          setYear(clean);
          emit(day, month, clean);
        }}
        placeholder="YYYY"
        className="w-full text-center bg-black/60 border border-white/15 rounded-lg px-1 py-1.5 text-xs text-white"
      />
    </div>
  );
}

export function ShootCalendarAdmin({
  initialShoots,
  initialCrew,
  studioEvents,
  studioName,
}: {
  initialShoots: ShootDutyRecord[];
  initialCrew: CrewMember[];
  studioEvents: LinkedStudioEvent[];
  studioName: string;
}) {
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const [tab, setTab] = useState<"calendar" | "list" | "crew">("calendar");
  const [shoots, setShoots] = useState<ShootDutyRecord[]>(initialShoots);
  const [crew, setCrew] = useState<CrewMember[]>(initialCrew);

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Shoot Editor Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<ShootDutyRecord | null>(null);
  const [pickCrewId, setPickCrewId] = useState("");

  // Crew Form State
  const [newCrewName, setNewCrewName] = useState("");
  const [newCrewRole, setNewCrewRole] = useState<CrewRole>("Candid Photographer");
  const [newCrewPhone, setNewCrewPhone] = useState("");
  const [newCrewRate, setNewCrewRate] = useState("2500");
  const [newCrewUpi, setNewCrewUpi] = useState("");
  const [savingCrew, setSavingCrew] = useState(false);

  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const crewClashesByDate = useMemo(
    () => detectCrewDoubleBookings(shoots),
    [shoots]
  );

  const shootsByDate = useMemo(() => {
    const map: Record<string, ShootDutyRecord[]> = {};
    for (const s of shoots) {
      if (!s.date) continue;
      if (!map[s.date]) map[s.date] = [];
      map[s.date].push(s);
    }
    return map;
  }, [shoots]);

  const unscheduledEventsByDate = useMemo(() => {
    const scheduledEventIds = new Set(shoots.map((s) => s.eventId).filter(Boolean));
    const map: Record<string, LinkedStudioEvent[]> = {};
    for (const ev of studioEvents) {
      if (!ev.eventDate || scheduledEventIds.has(ev.id)) continue;
      const iso = ev.eventDate.slice(0, 10);
      if (!map[iso]) map[iso] = [];
      map[iso].push(ev);
    }
    return map;
  }, [studioEvents, shoots]);

  const unscheduledEventsList = useMemo(() => {
    const scheduledIds = new Set(shoots.map((s) => s.eventId).filter(Boolean));
    return studioEvents.filter((ev) => !scheduledIds.has(ev.id)).slice(0, 12);
  }, [studioEvents, shoots]);

  const kpis = useMemo(() => {
    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
    let monthShoots = 0;
    let upcoming = 0;
    let crewPending = 0;
    let clashDays = 0;

    for (const s of shoots) {
      if (s.status === "Cancelled") continue;
      if (s.date.startsWith(monthPrefix)) monthShoots++;
      if (s.date >= todayIso) upcoming++;
      for (const a of s.assignments || []) {
        crewPending += Math.max(0, Number(a.agreedFee || 0) - Number(a.paidAmount || 0));
      }
    }
    for (const [dt, list] of Object.entries(shootsByDate)) {
      const active = list.filter((x) => x.status !== "Cancelled");
      if (active.length > 1 || (crewClashesByDate[dt]?.length || 0) > 0) {
        clashDays++;
      }
    }
    return { monthShoots, upcoming, crewPending, clashDays };
  }, [shoots, viewYear, viewMonth, todayIso, shootsByDate, crewClashesByDate]);

  // Crew Ledger Aggregation
  const crewLedger = useMemo(() => {
    const map = new Map<
      string,
      {
        shootsCount: number;
        totalAgreed: number;
        totalPaid: number;
        pending: number;
        items: { shootId: string; shootTitle: string; date: string; assignment: CrewAssignment }[];
      }
    >();

    for (const s of shoots) {
      if (s.status === "Cancelled") continue;
      for (const a of s.assignments || []) {
        const key = a.crewId || a.crewName.toLowerCase();
        if (!map.has(key)) {
          map.set(key, { shootsCount: 0, totalAgreed: 0, totalPaid: 0, pending: 0, items: [] });
        }
        const entry = map.get(key)!;
        entry.shootsCount += 1;
        entry.totalAgreed += Number(a.agreedFee || 0);
        entry.totalPaid += Number(a.paidAmount || 0);
        entry.pending += Math.max(0, Number(a.agreedFee || 0) - Number(a.paidAmount || 0));
        entry.items.push({ shootId: s.id, shootTitle: s.title, date: s.date, assignment: a });
      }
    }
    return map;
  }, [shoots]);

  function openNewShootModal(presetDate?: string, fromEvent?: LinkedStudioEvent) {
    const d = presetDate || selectedDate || todayIso;
    setDraft({
      id: "",
      title: fromEvent ? fromEvent.eventName : "",
      clientName: fromEvent ? fromEvent.clientName : "",
      clientPhone: fromEvent ? fromEvent.phone : "",
      eventId: fromEvent ? fromEvent.id : "",
      eventCode: fromEvent ? fromEvent.eventCode : "",
      date: fromEvent?.eventDate ? fromEvent.eventDate.slice(0, 10) : d,
      startTime: "10:00 AM",
      endTime: "10:00 PM",
      venue: fromEvent ? fromEvent.location : "",
      shootType: fromEvent?.eventType || "Wedding Shoot",
      status: "Confirmed",
      assignments: [],
      notes: "",
      createdAt: "",
      updatedAt: "",
    });
    setPickCrewId(crew[0]?.id || "");
    setErrorMsg("");
    setModalOpen(true);
  }

  function openEditShootModal(shoot: ShootDutyRecord) {
    setDraft({
      ...shoot,
      assignments: (shoot.assignments || []).map((a) => ({ ...a })),
    });
    setPickCrewId(crew[0]?.id || "");
    setErrorMsg("");
    setModalOpen(true);
  }

  function addCrewToDraft() {
    if (!draft) return;
    const picked = crew.find((c) => c.id === pickCrewId);
    const nextItem: CrewAssignment = picked
      ? {
          id: `asg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          crewId: picked.id,
          crewName: picked.name,
          role: picked.role,
          phone: picked.phone,
          agreedFee: picked.defaultRate || 0,
          paidAmount: 0,
          paymentStatus: "unpaid",
          dutyNote: "",
        }
      : {
          id: `asg-${Date.now().toString(36)}`,
          crewId: "",
          crewName: "Freelancer",
          role: "Candid Photographer",
          phone: "",
          agreedFee: 2500,
          paidAmount: 0,
          paymentStatus: "unpaid",
          dutyNote: "",
        };
    setDraft({ ...draft, assignments: [...draft.assignments, nextItem] });
  }

  async function handleSaveShoot(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_shoot",
          ...draft,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      const saved: ShootDutyRecord = data.shoot;
      setShoots((prev) => {
        const exists = prev.some((x) => x.id === saved.id);
        return exists
          ? prev.map((x) => (x.id === saved.id ? saved : x))
          : [saved, ...prev];
      });
      setSelectedDate(saved.date);
      setModalOpen(false);
      setDraft(null);
      notify(`Shoot "${saved.title}" saved to calendar!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteShoot(shoot: ShootDutyRecord) {
    if (!window.confirm(`Delete shoot "${shoot.title}" (${formatIndianDate(shoot.date)})?`)) {
      return;
    }
    try {
      const res = await fetch("/api/admin/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_shoot", id: shoot.id }),
      });
      if (!res.ok) throw new Error("Delete failed");
      setShoots((prev) => prev.filter((x) => x.id !== shoot.id));
      notify("Shoot removed from calendar.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleQuickMarkCrewPaid(shoot: ShootDutyRecord, assignmentId: string) {
    const nextAssignments: CrewAssignment[] = shoot.assignments.map((a) =>
      a.id === assignmentId
        ? { ...a, paidAmount: a.agreedFee, paymentStatus: "paid" as CrewPayStatus }
        : a
    );
    try {
      const res = await fetch("/api/admin/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_shoot",
          ...shoot,
          assignments: nextAssignments,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setShoots((prev) => prev.map((x) => (x.id === shoot.id ? data.shoot : x)));
      notify("Crew payment marked as Paid!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Payment update failed");
    }
  }

  async function saveCrewDirectory(nextCrew: CrewMember[], msg: string) {
    setSavingCrew(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_crew_list", crew: nextCrew }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save crew failed");
      setCrew(data.crew);
      notify(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save crew failed");
    } finally {
      setSavingCrew(false);
    }
  }

  async function handleAddCrewMember(e: React.FormEvent) {
    e.preventDefault();
    if (!newCrewName.trim()) return;
    const member: CrewMember = {
      id: `crew-${Date.now().toString(36)}`,
      name: newCrewName.trim(),
      role: newCrewRole,
      phone: newCrewPhone.trim(),
      defaultRate: Math.max(0, Number(newCrewRate) || 0),
      upiId: newCrewUpi.trim(),
      notes: "",
    };
    const next = [member, ...crew];
    await saveCrewDirectory(next, `${member.name} added to Studio Crew!`);
    setNewCrewName("");
    setNewCrewPhone("");
    setNewCrewUpi("");
  }

  function buildDutySheetWaLink(shoot: ShootDutyRecord, a: CrewAssignment): string {
    const waNum = normalizeWaPhone(a.phone);
    const lines = [
      `*SHOOT DUTY SHEET - ${studioName}*`,
      "--------------------------------",
      `Crew: *${a.crewName}* (${a.role})`,
      `Shoot: *${shoot.title}*${shoot.eventCode ? ` (${shoot.eventCode})` : ""}`,
      `Date: *${formatIndianDate(shoot.date)}*`,
      `Time: *${shoot.startTime}${shoot.endTime ? ` to ${shoot.endTime}` : ""}*`,
      `Venue: ${shoot.venue || "As confirmed"}`,
      shoot.clientName ? `Client: ${shoot.clientName}${shoot.clientPhone ? ` (${shoot.clientPhone})` : ""}` : "",
      a.agreedFee > 0 ? `Agreed Payout: \u20B9${a.agreedFee.toLocaleString("en-IN")}` : "",
      a.dutyNote ? `Duty Note: ${a.dutyNote}` : "",
      shoot.notes ? `Shoot Instructions: ${shoot.notes}` : "",
      "--------------------------------",
      "Kripya time se 30 minute pehle venue par pahunch kar update dein.",
    ]
      .filter(Boolean)
      .join("\n");

    return waNum
      ? `https://wa.me/${waNum}?text=${encodeURIComponent(lines)}`
      : `https://wa.me/?text=${encodeURIComponent(lines)}`;
  }

  function changeMonth(delta: number) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  const selectedDayShoots = shootsByDate[selectedDate] || [];
  const selectedDayUnscheduled = unscheduledEventsByDate[selectedDate] || [];
  const selectedDayCrewClashes = crewClashesByDate[selectedDate] || [];

  const filteredListShoots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...shoots]
      .filter((s) => {
        if (statusFilter !== "all" && s.status !== statusFilter) return false;
        if (q) {
          const crewNames = (s.assignments || []).map((a) => a.crewName).join(" ");
          const hay = `${s.title} ${s.clientName} ${s.venue} ${s.eventCode} ${crewNames}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [shoots, statusFilter, search]);

  return (
    <div className="space-y-5">
      {/* KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">
            {MONTH_NAMES[viewMonth]} Shoots
          </div>
          <div className="text-2xl font-semibold mt-1">{kpis.monthShoots}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Upcoming Shoots</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">{kpis.upcoming}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Clash / Busy Days</div>
          <div className={`text-2xl font-semibold mt-1 ${kpis.clashDays > 0 ? "text-rose-400" : "text-emerald-400"}`}>
            {kpis.clashDays}
          </div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Crew Balance Due</div>
          <div className="text-2xl font-semibold mt-1 text-sky-300">
            {"\u20B9"}{kpis.crewPending.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Top Tabs & Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["calendar", "Monthly Calendar"],
              ["list", `All Shoots & Duties (${shoots.length})`],
              ["crew", `Crew & Payment Khata (${crew.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs border transition ${
                tab === id
                  ? "bg-amber-500 text-black border-amber-400 font-semibold"
                  : "border-white/15 text-neutral-300 hover:border-amber-400/50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openNewShootModal(selectedDate)}
          className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2 text-xs transition"
        >
          <Plus className="w-4 h-4" /> Schedule New Shoot
        </button>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4" /> {toast}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
          {errorMsg}
        </div>
      )}

      {/* ====================================================================
          TAB 1: VISUAL MONTHLY CALENDAR + DAY INSPECTOR
      ==================================================================== */}
      {tab === "calendar" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Monthly Grid */}
          <div className="xl:col-span-8 glass gold p-4 rounded-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  className="p-2 rounded-lg border border-white/15 hover:border-amber-400/50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h2 className="text-base sm:text-lg font-bold text-white min-w-[160px] text-center">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </h2>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  className="p-2 rounded-lg border border-white/15 hover:border-amber-400/50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  setSelectedDate(todayIso);
                }}
                className="px-3 py-1.5 rounded-lg border border-amber-400/40 text-amber-200 text-xs"
              >
                Today
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold muted">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map((iso, idx) => {
                if (!iso) {
                  return <div key={`blank-${idx}`} className="min-h-[82px] rounded-lg bg-black/20" />;
                }

                const dayNum = Number(iso.slice(8, 10));
                const dayShoots = (shootsByDate[iso] || []).filter((s) => s.status !== "Cancelled");
                const dayEvents = unscheduledEventsByDate[iso] || [];
                const totalItems = dayShoots.length + dayEvents.length;
                const hasCrewClash = (crewClashesByDate[iso]?.length || 0) > 0;
                const hasMultiShoot = totalItems > 1;
                const isSelected = selectedDate === iso;
                const isToday = iso === todayIso;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(iso)}
                    className={`min-h-[82px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition ${
                      isSelected
                        ? "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400"
                        : hasCrewClash
                          ? "border-rose-500/70 bg-rose-950/35 hover:border-rose-400"
                          : "border-white/10 bg-black/40 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${
                          isToday
                            ? "bg-amber-500 text-black"
                            : "text-neutral-200"
                        }`}
                      >
                        {dayNum}
                      </span>
                      {(hasCrewClash || hasMultiShoot) && (
                        <span
                          title={
                            hasCrewClash
                              ? `Crew double-booked: ${crewClashesByDate[iso].join(", ")}`
                              : `${totalItems} shoots on same date`
                          }
                          className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                            hasCrewClash
                              ? "bg-rose-600 text-white"
                              : "bg-amber-500/25 text-amber-300"
                          }`}
                        >
                          {hasCrewClash ? "CLASH" : `${totalItems}x`}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 mt-1">
                      {dayShoots.slice(0, 2).map((s) => (
                        <div
                          key={s.id}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-200 truncate font-medium"
                        >
                          {s.title}
                        </div>
                      ))}
                      {dayShoots.length < 2 &&
                        dayEvents.slice(0, 2 - dayShoots.length).map((ev) => (
                          <div
                            key={ev.id}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 truncate"
                          >
                            {ev.eventName}
                          </div>
                        ))}
                      {totalItems > 2 && (
                        <div className="text-[9px] muted pl-1">+{totalItems - 2} more</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Selected Date Details + Quick Import */}
          <div className="xl:col-span-4 space-y-4">
            <div className="glass gold p-4 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                    Selected Date
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {formatIndianDate(selectedDate)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openNewShootModal(selectedDate)}
                  className="flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-2.5 py-1.5 text-[11px]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Shoot
                </button>
              </div>

              {selectedDayCrewClashes.length > 0 && (
                <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/45 text-rose-200 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>Crew Double-Booking Alert:</strong>{" "}
                    {selectedDayCrewClashes.join(", ")} is assigned to multiple shoots on this date!
                  </div>
                </div>
              )}

              {selectedDayShoots.length === 0 && selectedDayUnscheduled.length === 0 ? (
                <div className="py-6 text-center text-xs muted">
                  Is date par koi shoot scheduled nahi hai. Date free hai!
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDayShoots.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-black/45 border border-white/10 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-white">{s.title}</div>
                          <div className="text-[11px] muted flex items-center gap-2 flex-wrap mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {s.startTime}
                            </span>
                            {s.venue && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {s.venue}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                          {s.status}
                        </span>
                      </div>

                      {s.assignments.length > 0 ? (
                        <div className="space-y-1.5 pt-1 border-t border-white/10">
                          {s.assignments.map((a) => (
                            <div
                              key={a.id}
                              className="flex items-center justify-between gap-2 bg-black/40 px-2 py-1.5 rounded-lg"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-neutral-100 truncate">
                                  {a.crewName}{" "}
                                  <span className="text-[10px] muted font-normal">({a.role})</span>
                                </div>
                                <div className="text-[10px] text-amber-300">
                                  Fee: {"\u20B9"}{a.agreedFee.toLocaleString("en-IN")} • Paid: {"\u20B9"}
                                  {a.paidAmount.toLocaleString("en-IN")}
                                </div>
                              </div>
                              <a
                                href={buildDutySheetWaLink(s, a)}
                                target="_blank"
                                rel="noreferrer"
                                className="shrink-0 flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1 text-[10px] font-semibold"
                              >
                                <MessageCircle className="w-3 h-3" /> Duty
                              </a>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-200/80">
                          No crew assigned yet.
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openEditShootModal(s)}
                          className="flex-1 rounded-lg border border-white/15 hover:border-amber-400/50 py-1 text-[11px] font-semibold text-neutral-200"
                        >
                          Edit / Assign Crew
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteShoot(s)}
                          className="p-1.5 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {selectedDayUnscheduled.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-xl bg-sky-950/25 border border-sky-500/35 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">
                          Studio Event (No Crew Yet)
                        </span>
                        <span className="text-[10px] muted">{ev.eventCode}</span>
                      </div>
                      <div className="font-bold text-white">{ev.eventName}</div>
                      <div className="text-[11px] muted">
                        {[ev.clientName, ev.location].filter(Boolean).join(" \u2022 ")}
                      </div>
                      <button
                        type="button"
                        onClick={() => openNewShootModal(selectedDate, ev)}
                        className="w-full rounded-lg bg-sky-500/25 hover:bg-sky-500/40 text-sky-200 py-1.5 text-[11px] font-semibold"
                      >
                        + Assign Crew & Add to Calendar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Import Panel for Unscheduled Studio Events */}
            {unscheduledEventsList.length > 0 && (
              <div className="glass gold p-4 rounded-xl space-y-2.5">
                <div className="text-xs font-bold text-amber-300">
                  Import From Studio Events ({unscheduledEventsList.length})
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {unscheduledEventsList.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{ev.eventName}</div>
                        <div className="text-[10px] muted">
                          {ev.eventDate ? formatIndianDate(ev.eventDate) : "No date"} • {ev.eventCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openNewShootModal(ev.eventDate?.slice(0, 10) || todayIso, ev)}
                        className="shrink-0 rounded-lg border border-amber-400/45 text-amber-200 hover:bg-amber-500/15 px-2.5 py-1 text-[10px] font-semibold"
                      >
                        + Schedule
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: ALL SHOOTS & DUTY SHEETS LIST
      ==================================================================== */}
      {tab === "list" && (
        <div className="space-y-4">
          <div className="glass gold p-3 rounded-xl flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-black/60 border border-amber-500/30 rounded-lg px-3 py-2 text-xs text-white"
            >
              <option value="all">All Statuses</option>
              {SHOOT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shoot, client, venue or cameraman name..."
                className="w-full bg-black/55 border border-white/15 rounded-lg pl-8 pr-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {filteredListShoots.length === 0 ? (
            <div className="glass gold p-10 rounded-xl text-center space-y-2">
              <Calendar className="w-9 h-9 mx-auto text-amber-400/60" />
              <div className="text-sm font-semibold text-white">No Shoots Scheduled Yet</div>
              <div className="text-xs muted">
                Click "Schedule New Shoot" or import an existing event from Calendar view.
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredListShoots.map((s) => {
                const sameDayCount = (shootsByDate[s.date] || []).filter(
                  (x) => x.status !== "Cancelled"
                ).length;
                const crewClash = crewClashesByDate[s.date] || [];

                return (
                  <div
                    key={s.id}
                    className={`glass gold p-4 rounded-xl border space-y-3 ${
                      crewClash.length > 0 ? "border-rose-500/60" : "border-white/10"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-white/10">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            {formatIndianDate(s.date)}
                          </span>
                          <span className="text-xs muted">
                            {s.startTime}{s.endTime ? ` - ${s.endTime}` : ""}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-neutral-200">
                            {s.status}
                          </span>
                          {sameDayCount > 1 && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/25 text-amber-200 font-bold">
                              {sameDayCount} Shoots Same Day
                            </span>
                          )}
                          {crewClash.length > 0 && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-rose-600 text-white font-bold">
                              Crew Clash: {crewClash.join(", ")}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-white">{s.title}</h3>
                        <div className="text-xs muted">
                          {[s.shootType, s.clientName, s.clientPhone, s.venue]
                            .filter(Boolean)
                            .join(" \u2022 ")}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditShootModal(s)}
                          className="rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3 py-1.5 text-xs"
                        >
                          Edit / Crew
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteShoot(s)}
                          className="p-2 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {s.assignments.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {s.assignments.map((a) => {
                          const pending = Math.max(0, a.agreedFee - a.paidAmount);
                          return (
                            <div
                              key={a.id}
                              className="p-2.5 rounded-lg bg-black/45 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <div className="font-semibold text-white">
                                  {a.crewName}{" "}
                                  <span className="text-[11px] muted font-normal">({a.role})</span>
                                </div>
                                <div className="text-[11px] muted">
                                  Agreed: {"\u20B9"}{a.agreedFee.toLocaleString("en-IN")} | Paid: {"\u20B9"}
                                  {a.paidAmount.toLocaleString("en-IN")}
                                  {pending > 0 ? (
                                    <span className="text-amber-300 font-semibold">
                                      {" "}• Due: {"\u20B9"}{pending.toLocaleString("en-IN")}
                                    </span>
                                  ) : (
                                    <span className="text-emerald-400 font-semibold"> • Paid</span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {pending > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => void handleQuickMarkCrewPaid(s, a.id)}
                                    className="rounded-lg border border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold"
                                  >
                                    Mark Paid
                                  </button>
                                )}
                                <a
                                  href={buildDutySheetWaLink(s, a)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-[10px] font-semibold"
                                >
                                  <MessageCircle className="w-3 h-3" /> Send Duty
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 3: CREW DIRECTORY & FREELANCER PAYMENT KHATA
      ==================================================================== */}
      {tab === "crew" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Add Crew Member Form */}
          <form
            onSubmit={handleAddCrewMember}
            className="lg:col-span-4 glass gold p-4 rounded-xl space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" /> Add Team / Freelancer
            </h3>

            <div>
              <label className="text-[11px] muted block mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={newCrewName}
                onChange={(e) => setNewCrewName(e.target.value)}
                placeholder="e.g. Aman Drone Pilot"
                className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Primary Role</label>
              <select
                value={newCrewRole}
                onChange={(e) => setNewCrewRole(e.target.value as CrewRole)}
                className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
              >
                {CREW_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] muted block mb-1">WhatsApp Mobile</label>
                <input
                  type="tel"
                  value={newCrewPhone}
                  onChange={(e) => setNewCrewPhone(e.target.value)}
                  placeholder="10-digit number"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Per-Day Rate ({"\u20B9"})</label>
                <input
                  type="number"
                  min={0}
                  value={newCrewRate}
                  onChange={(e) => setNewCrewRate(e.target.value)}
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-amber-300 font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">UPI ID (Optional for Payout)</label>
              <input
                type="text"
                value={newCrewUpi}
                onChange={(e) => setNewCrewUpi(e.target.value)}
                placeholder="name@ybl"
                className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingCrew}
              className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2 text-xs"
            >
              {savingCrew ? "Saving..." : "+ Add to Crew Directory"}
            </button>
          </form>

          {/* Crew Khata Cards */}
          <div className="lg:col-span-8 space-y-3">
            {crew.length === 0 ? (
              <div className="glass gold p-10 rounded-xl text-center space-y-2">
                <Wallet className="w-9 h-9 mx-auto text-amber-400/60" />
                <div className="text-sm font-semibold text-white">No Crew Members Added Yet</div>
                <div className="text-xs muted">
                  Apne regular Candid, Traditional, Drone aur Video Editors ko add karein taaki
                  1 click mein duty aur hisaab track ho sake.
                </div>
              </div>
            ) : (
              crew.map((m) => {
                const stats = crewLedger.get(m.id) || {
                  shootsCount: 0,
                  totalAgreed: 0,
                  totalPaid: 0,
                  pending: 0,
                  items: [],
                };
                const waNum = normalizeWaPhone(m.phone);
                const khataMsg = [
                  `Namaste *${m.name}* ji! *${studioName}* Crew Payment Hisaab:`,
                  `Total Shoots: ${stats.shootsCount}`,
                  `Total Agreed: \u20B9${stats.totalAgreed.toLocaleString("en-IN")}`,
                  `Total Paid: \u20B9${stats.totalPaid.toLocaleString("en-IN")}`,
                  `Balance Pending: *\u20B9${stats.pending.toLocaleString("en-IN")}*`,
                ].join("\n");

                return (
                  <div
                    key={m.id}
                    className="glass gold p-4 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm text-white">{m.name}</strong>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                          {m.role}
                        </span>
                      </div>
                      <div className="text-[11px] muted">
                        {[
                          m.phone,
                          `Default: \u20B9${m.defaultRate.toLocaleString("en-IN")}/day`,
                          m.upiId ? `UPI: ${m.upiId}` : "",
                        ]
                          .filter(Boolean)
                          .join(" \u2022 ")}
                      </div>
                      <div className="text-[11px] text-neutral-300">
                        Shoots: <strong>{stats.shootsCount}</strong> • Agreed:{" "}
                        <strong>{"\u20B9"}{stats.totalAgreed.toLocaleString("en-IN")}</strong> • Paid:{" "}
                        <strong className="text-emerald-400">
                          {"\u20B9"}{stats.totalPaid.toLocaleString("en-IN")}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="text-right">
                        <div className="text-[10px] muted">Pending Payout</div>
                        <div
                          className={`text-base font-bold ${
                            stats.pending > 0 ? "text-amber-300" : "text-emerald-400"
                          }`}
                        >
                          {"\u20B9"}{stats.pending.toLocaleString("en-IN")}
                        </div>
                      </div>

                      {waNum && (
                        <a
                          href={`https://wa.me/${waNum}?text=${encodeURIComponent(khataMsg)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-[11px] font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Khata WA
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`Remove ${m.name} from crew directory?`)) return;
                          void saveCrewDirectory(
                            crew.filter((x) => x.id !== m.id),
                            `${m.name} removed.`
                          );
                        }}
                        className="p-2 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: CREATE / EDIT SHOOT & ASSIGN CREW
      ==================================================================== */}
      {modalOpen && draft && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveShoot}
            className="glass gold rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-4 border border-amber-500/40 text-xs"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  {draft.id ? "Edit Shoot & Crew Duties" : "Schedule New Shoot"}
                </h3>
                <p className="text-[11px] muted">
                  Shoot date, venue aur cameramen/drone crew assign karein.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg border border-white/15 text-neutral-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Shoot Title *</label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. Shivam & Ragni Wedding Baraat"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Shoot Date (DD/MM/YYYY) *</label>
                <IndianDatePicker
                  value={draft.date}
                  onChange={(val) => setDraft({ ...draft, date: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Client Name</label>
                <input
                  type="text"
                  value={draft.clientName}
                  onChange={(e) => setDraft({ ...draft, clientName: e.target.value })}
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Client Phone</label>
                <input
                  type="tel"
                  value={draft.clientPhone}
                  onChange={(e) => setDraft({ ...draft, clientPhone: e.target.value })}
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Status</label>
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({ ...draft, status: e.target.value as ShootStatus })
                  }
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-amber-200 font-semibold"
                >
                  {SHOOT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Start Time</label>
                <input
                  type="text"
                  value={draft.startTime}
                  onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                  placeholder="10:00 AM"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">End Time (Optional)</label>
                <input
                  type="text"
                  value={draft.endTime}
                  onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                  placeholder="10:00 PM"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Venue / Location</label>
                <input
                  type="text"
                  value={draft.venue}
                  onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
                  placeholder="Aannpoorna Garden, Mohandra"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-white"
                />
              </div>
            </div>

            {/* Crew Assignment Section */}
            <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-amber-300">
                  Assigned Crew / Freelancers ({draft.assignments.length})
                </strong>
                <div className="flex items-center gap-2">
                  {crew.length > 0 && (
                    <select
                      value={pickCrewId}
                      onChange={(e) => setPickCrewId(e.target.value)}
                      className="bg-black/70 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white"
                    >
                      {crew.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.role})
                        </option>
                      ))}
                      <option value="">+ Custom Freelancer</option>
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={addCrewToDraft}
                    className="flex items-center gap-1 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    <Plus className="w-3 h-3" /> Add Crew
                  </button>
                </div>
              </div>

              {draft.assignments.length === 0 ? (
                <div className="text-[11px] muted text-center py-3">
                  Abhi koi cameraman assign nahi hai. "Add Crew" dabakar team add karein.
                </div>
              ) : (
                <div className="space-y-2">
                  {draft.assignments.map((a, idx) => (
                    <div
                      key={a.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-black/50 p-2.5 rounded-lg border border-white/10"
                    >
                      <div className="sm:col-span-3">
                        <label className="text-[10px] muted block">Name</label>
                        <input
                          type="text"
                          value={a.crewName}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              assignments: draft.assignments.map((x, i) =>
                                i === idx ? { ...x, crewName: e.target.value } : x
                              ),
                            })
                          }
                          className="w-full bg-black/60 border border-white/15 rounded px-2 py-1 text-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="text-[10px] muted block">Role</label>
                        <select
                          value={a.role}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              assignments: draft.assignments.map((x, i) =>
                                i === idx ? { ...x, role: e.target.value as CrewRole } : x
                              ),
                            })
                          }
                          className="w-full bg-black/60 border border-white/15 rounded px-1.5 py-1 text-white"
                        >
                          {CREW_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] muted block">Phone</label>
                        <input
                          type="tel"
                          value={a.phone}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              assignments: draft.assignments.map((x, i) =>
                                i === idx ? { ...x, phone: e.target.value } : x
                              ),
                            })
                          }
                          className="w-full bg-black/60 border border-white/15 rounded px-2 py-1 text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-amber-300 block">Fee ({"\u20B9"})</label>
                        <input
                          type="number"
                          min={0}
                          value={a.agreedFee}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              assignments: draft.assignments.map((x, i) =>
                                i === idx ? { ...x, agreedFee: Math.max(0, Number(e.target.value) || 0) } : x
                              ),
                            })
                          }
                          className="w-full bg-black/60 border border-amber-500/35 rounded px-2 py-1 text-amber-300 font-semibold"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="text-[10px] text-emerald-400 block">Paid</label>
                        <input
                          type="number"
                          min={0}
                          value={a.paidAmount}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              assignments: draft.assignments.map((x, i) =>
                                i === idx ? { ...x, paidAmount: Math.max(0, Number(e.target.value) || 0) } : x
                              ),
                            })
                          }
                          className="w-full bg-black/60 border border-emerald-500/35 rounded px-1.5 py-1 text-emerald-300"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              assignments: draft.assignments.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-1.5 rounded text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Gear / Shoot Notes</label>
              <textarea
                rows={2}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="e.g. Carry Drone extra batteries + Godox AD200 + 2 LED walls..."
                className="w-full bg-black/60 border border-white/15 rounded-lg p-2.5 text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-white/15 text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? "Saving..." : "Save Shoot Schedule"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}