"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import {
  WA_CATEGORY_LABELS,
  WA_PLACEHOLDERS,
  buildWaUrl,
  formatWaDate,
  normalizeIndianWa,
  renderWaTemplate,
  type WaContactItem,
  type WaContactSource,
  type WaSentLog,
  type WaStudioInfo,
  type WaTemplate,
  type WaTemplateCategory,
} from "@/lib/whatsapp-center";

const SOURCE_TABS: { id: "all" | "pending" | "occasion" | WaContactSource; label: string }[] = [
  { id: "all", label: "All Contacts" },
  { id: "pending", label: "Needs Follow-up" },
  { id: "event", label: "Events" },
  { id: "inquiry", label: "Inquiries" },
  { id: "billing", label: "Billing Due" },
  { id: "print", label: "Print Orders" },
  { id: "invitation", label: "Invitations" },
  { id: "occasion", label: "Anniversary" },
];

function sourceBadgeStyle(source: WaContactSource): string {
  switch (source) {
    case "event":
      return "bg-sky-500/20 text-sky-300";
    case "inquiry":
      return "bg-purple-500/20 text-purple-300";
    case "billing":
      return "bg-amber-500/25 text-amber-300";
    case "print":
      return "bg-emerald-500/20 text-emerald-300";
    case "invitation":
      return "bg-rose-500/20 text-rose-300";
    default:
      return "bg-white/10 text-neutral-300";
  }
}

export function WhatsAppCenterAdmin({
  contacts,
  initialTemplates,
  initialLogs,
  studioInfo,
}: {
  contacts: WaContactItem[];
  initialTemplates: WaTemplate[];
  initialLogs: WaSentLog[];
  studioInfo: WaStudioInfo;
}) {
  const [tab, setTab] = useState<"compose" | "templates" | "history">("compose");
  const [templates, setTemplates] = useState<WaTemplate[]>(initialTemplates);
  const [logs, setLogs] = useState<WaSentLog[]>(initialLogs);
  const [reviewUrl, setReviewUrl] = useState(studioInfo.reviewUrl || "");
  const [origin, setOrigin] = useState("https://suraj-studio-mohandra.vercel.app");

  // Compose state
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "pending" | "occasion" | WaContactSource
  >("all");
  const [search, setSearch] = useState("");
  const [selectedContactKey, setSelectedContactKey] = useState<string>(
    contacts[0]?.key || "manual"
  );
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualEvent, setManualEvent] = useState("Wedding Shoot");
  const [manualAmount, setManualAmount] = useState("");

  const [tplCategory, setTplCategory] = useState<WaTemplateCategory | "all">("all");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    initialTemplates[0]?.id || ""
  );
  const [composedText, setComposedText] = useState("");
  const [copied, setCopied] = useState(false);

  // Template manager state
  const [editingTplId, setEditingTplId] = useState<string>(
    initialTemplates[0]?.id || ""
  );
  const [savingTemplates, setSavingTemplates] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  // Hydrate relative URLs with actual origin
  const hydratedContacts = useMemo(() => {
    const fixUrl = (u: string) => (u && u.startsWith("/") ? `${origin}${u}` : u);
    return contacts.map((c) => ({
      ...c,
      galleryUrl: fixUrl(c.galleryUrl),
      trackUrl: fixUrl(c.trackUrl),
      inviteUrl: fixUrl(c.inviteUrl),
      flipbookUrl: fixUrl(c.flipbookUrl),
    }));
  }, [contacts, origin]);

  const activeStudio: WaStudioInfo = useMemo(
    () => ({ ...studioInfo, reviewUrl: reviewUrl.trim() || studioInfo.reviewUrl }),
    [studioInfo, reviewUrl]
  );

  const lastSentByContact = useMemo(() => {
    const map = new Map<string, WaSentLog>();
    for (const l of logs) {
      if (l.contactKey && !map.has(l.contactKey)) {
        map.set(l.contactKey, l);
      }
    }
    return map;
  }, [logs]);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hydratedContacts.filter((c) => {
      if (sourceFilter === "pending" && !c.needsFollowUp) return false;
      if (sourceFilter === "occasion" && c.anniversaryDays === null) return false;
      if (
        sourceFilter !== "all" &&
        sourceFilter !== "pending" &&
        sourceFilter !== "occasion" &&
        c.source !== sourceFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${c.name} ${c.phone} ${c.eventName} ${c.eventCode} ${c.orderCode} ${c.subtitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hydratedContacts, sourceFilter, search]);

  const selectedContact: WaContactItem | null = useMemo(() => {
    if (selectedContactKey === "manual") {
      return {
        key: "manual",
        source: "inquiry",
        name: manualName.trim() || "Client",
        phone: manualPhone.trim(),
        subtitle: "Quick Manual Number",
        badge: "Manual",
        eventName: manualEvent.trim() || "Photography Event",
        eventCode: "-",
        eventDate: "",
        venue: activeStudio.studioAddress,
        galleryUrl: `${origin}/gallery`,
        trackUrl: `${origin}/track`,
        inviteUrl: "-",
        flipbookUrl: "-",
        orderCode: "-",
        productName: "Photo Frame",
        deliveryDate: "",
        amount: Math.max(0, Number(manualAmount) || 0),
        selectionCount: 0,
        photoCount: 0,
        anniversaryDays: null,
        needsFollowUp: false,
      };
    }
    return (
      hydratedContacts.find((c) => c.key === selectedContactKey) ||
      hydratedContacts[0] ||
      null
    );
  }, [
    selectedContactKey,
    hydratedContacts,
    manualName,
    manualPhone,
    manualEvent,
    manualAmount,
    activeStudio.studioAddress,
    origin,
  ]);

  const visibleTemplates = useMemo(
    () =>
      tplCategory === "all"
        ? templates
        : templates.filter((t) => t.category === tplCategory),
    [templates, tplCategory]
  );

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || templates[0] || null,
    [templates, selectedTemplateId]
  );

  // Re-render preview whenever contact, template, or manual fields change
  useEffect(() => {
    if (!selectedTemplate) return;
    setComposedText(renderWaTemplate(selectedTemplate.body, selectedContact, activeStudio));
  }, [selectedTemplate, selectedContact, activeStudio]);

  async function logSentMessage(
    contact: WaContactItem | null,
    tpl: WaTemplate | null,
    message: string
  ) {
    try {
      const res = await fetch("/api/admin/whatsapp-center", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_sent",
          contactKey: contact?.key || "manual",
          contactName: contact?.name || "Client",
          phone: contact?.phone || "",
          templateId: tpl?.id || "custom",
          templateName: tpl?.name || "Custom Message",
          messagePreview: message.slice(0, 320),
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.logs)) {
        setLogs(data.logs);
      }
    } catch {
      // Non-blocking log
    }
  }

  function handleSendNow() {
    if (!composedText.trim()) return;
    const phone = selectedContact?.phone || "";
    const url = buildWaUrl(phone, composedText);
    window.open(url, "_blank", "noopener,noreferrer");
    void logSentMessage(selectedContact, selectedTemplate, composedText);
    notify(
      normalizeIndianWa(phone)
        ? `WhatsApp opened for ${selectedContact?.name || "Client"} & logged!`
        : "WhatsApp opened (select contact inside WhatsApp) & logged!"
    );
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(composedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      notify("Message copied!");
    } catch {
      setErrorMsg("Could not copy text.");
    }
  }

  function handleQuickPickContact(c: WaContactItem) {
    setSelectedContactKey(c.key);
    // Auto-select most helpful template for this contact's state
    if (c.source === "inquiry") setSelectedTemplateId("inq-welcome");
    else if (c.source === "billing" && c.amount > 0) setSelectedTemplateId("pay-reminder");
    else if (c.source === "print") setSelectedTemplateId("print-ready");
    else if (c.source === "invitation") setSelectedTemplateId("inv-share");
    else if (c.source === "event") {
      if (c.photoCount > 0 && c.selectionCount === 0) setSelectedTemplateId("gal-ready");
      else if (c.selectionCount > 0) setSelectedTemplateId("alb-designing");
      else setSelectedTemplateId("book-confirm");
    }
  }

  async function handleSaveTemplates(nextList?: WaTemplate[], msg?: string) {
    const target = nextList || templates;
    setSavingTemplates(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/whatsapp-center", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_templates", templates: target }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setTemplates(data.templates);
      notify(msg || "WhatsApp templates saved!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingTemplates(false);
    }
  }

  async function handleResetTemplates() {
    if (!window.confirm("Reset all Hinglish templates back to factory defaults?")) return;
    setSavingTemplates(true);
    try {
      const res = await fetch("/api/admin/whatsapp-center", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_templates" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");
      setTemplates(data.templates);
      setEditingTplId(data.templates[0]?.id || "");
      notify("Templates reset to defaults.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setSavingTemplates(false);
    }
  }

  async function handleSaveReviewUrl() {
    setSavingConfig(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/whatsapp-center", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_config", reviewUrl: reviewUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save review link");
      setReviewUrl(data.reviewUrl || "");
      notify("Google Review Link saved!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingConfig(false);
    }
  }

  const editingTpl = templates.find((t) => t.id === editingTplId) || templates[0];

  const kpis = useMemo(() => {
    const pendingCount = contacts.filter((c) => c.needsFollowUp).length;
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const sentToday = logs.filter((l) => (l.sentAt || "").startsWith(todayPrefix)).length;
    return {
      totalContacts: contacts.length,
      pendingCount,
      sentToday,
      templatesCount: templates.length,
    };
  }, [contacts, logs, templates]);

  return (
    <div className="space-y-5">
      {/* KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Studio Contacts</div>
          <div className="text-2xl font-semibold mt-1">{kpis.totalContacts}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Needs Follow-up</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">{kpis.pendingCount}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Sent Today</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">{kpis.sentToday}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Ready Templates</div>
          <div className="text-2xl font-semibold mt-1 text-sky-300">{kpis.templatesCount}</div>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["compose", "1-Click Follow-up Center"],
            ["templates", `Edit Templates & Review Link (${templates.length})`],
            ["history", `Sent History (${logs.length})`],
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
          TAB 1: 1-CLICK WHATSAPP COMPOSER
      ==================================================================== */}
      {tab === "compose" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Smart Contact Queue */}
          <div className="xl:col-span-5 glass gold p-4 rounded-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-white">1. Pick Client / Lead</strong>
              <button
                type="button"
                onClick={() => setSelectedContactKey("manual")}
                className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                  selectedContactKey === "manual"
                    ? "bg-amber-500 text-black border-amber-400 font-bold"
                    : "border-amber-400/45 text-amber-200 hover:bg-amber-500/10"
                }`}
              >
                + Manual Number
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, event code or order ID..."
                className="w-full bg-black/55 border border-white/15 rounded-lg pl-8 pr-3 py-2 text-xs text-white"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SOURCE_TABS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSourceFilter(st.id)}
                  className={`px-2.5 py-1 rounded-full text-[10px] border transition ${
                    sourceFilter === st.id
                      ? "bg-amber-500/25 border-amber-400 text-amber-200 font-bold"
                      : "border-white/10 text-neutral-400 hover:border-white/25"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {selectedContactKey === "manual" && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2 text-xs">
                <div className="font-semibold text-amber-200">Quick Walk-in / Manual Contact</div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Client Name"
                    className="bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                  />
                  <input
                    type="tel"
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    placeholder="10-digit WhatsApp"
                    className="bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                  />
                  <input
                    type="text"
                    value={manualEvent}
                    onChange={(e) => setManualEvent(e.target.value)}
                    placeholder="Event / Purpose"
                    className="bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                  />
                  <input
                    type="number"
                    value={manualAmount}
                    onChange={(e) => setManualAmount(e.target.value)}
                    placeholder="Amount (Rs.)"
                    className="bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-amber-300"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filteredContacts.length === 0 ? (
                <div className="py-8 text-center text-xs muted">
                  Is filter mein koi contact nahi mila.
                </div>
              ) : (
                filteredContacts.map((c) => {
                  const active = selectedContactKey === c.key;
                  const lastLog = lastSentByContact.get(c.key);
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => handleQuickPickContact(c)}
                      className={`w-full text-left p-3 rounded-xl border transition space-y-1 ${
                        active
                          ? "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400"
                          : "border-white/10 bg-black/40 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-xs text-white truncate">{c.name}</strong>
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${sourceBadgeStyle(
                            c.source
                          )}`}
                        >
                          {c.badge}
                        </span>
                      </div>
                      <div className="text-[11px] muted truncate">
                        {c.phone || "No phone"} {"\u2022"} {c.subtitle}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-amber-300/90">
                          {c.amount > 0 ? `\u20B9${c.amount.toLocaleString("en-IN")}` : ""}
                          {c.anniversaryDays !== null && c.anniversaryDays <= 14
                            ? `${c.amount > 0 ? " | " : ""}Anniversary in ${Math.max(0, c.anniversaryDays)}d`
                            : ""}
                        </span>
                        {lastLog && (
                          <span className="text-emerald-400 inline-flex items-center gap-1">
                            <Check className="w-2.5 h-2.5" /> Sent {formatWaDate(lastLog.sentAt)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Template Selector + Live WhatsApp Preview */}
          <div className="xl:col-span-7 glass gold p-4 rounded-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <strong className="text-sm text-white">2. Choose Template & Send</strong>
                <div className="text-xs muted">
                  To:{" "}
                  <strong className="text-amber-300">
                    {selectedContact?.name || "Client"}
                  </strong>{" "}
                  ({selectedContact?.phone || "select contact in WhatsApp"})
                </div>
              </div>
              {selectedContact?.amount ? (
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300">
                  Amount: {"\u20B9"}{selectedContact.amount.toLocaleString("en-IN")}
                </span>
              ) : null}
            </div>

            {/* Category filter chips */}
            <div className="flex flex-wrap gap-1.5">
              {WA_CATEGORY_LABELS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setTplCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                    tplCategory === cat.id
                      ? "bg-emerald-600/30 border-emerald-400 text-emerald-200 font-semibold"
                      : "border-white/10 text-neutral-400 hover:border-white/25"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Template buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {visibleTemplates.map((t) => {
                const active = selectedTemplate?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(t.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs transition ${
                      active
                        ? "border-emerald-400 bg-emerald-500/15 text-emerald-100 font-semibold"
                        : "border-white/10 bg-black/45 text-neutral-300 hover:border-white/25"
                    }`}
                  >
                    <div className="truncate">{t.name}</div>
                    <div className="text-[10px] muted uppercase mt-0.5">{t.category}</div>
                  </button>
                );
              })}
            </div>

            {/* Editable WhatsApp Message Preview Bubble */}
            <div className="p-4 rounded-2xl bg-[#0b1f17] border border-emerald-700/50 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-emerald-300">
                <span className="font-semibold">Live WhatsApp Message (Editable)</span>
                <span>{composedText.length} chars</span>
              </div>
              <textarea
                rows={10}
                value={composedText}
                onChange={(e) => setComposedText(e.target.value)}
                className="w-full rounded-xl bg-[#06140e] border border-emerald-800/60 p-3 text-xs sm:text-sm text-emerald-50 leading-relaxed focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSendNow}
                className="flex-1 min-w-[200px] flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 text-sm transition"
              >
                <MessageCircle className="w-4 h-4" /> Send on WhatsApp & Log
              </button>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 hover:border-amber-400/50 px-4 py-3 text-xs font-semibold text-neutral-200"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied!" : "Copy Text"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: EDIT TEMPLATES & GOOGLE REVIEW URL
      ==================================================================== */}
      {tab === "templates" && (
        <div className="space-y-4">
          {/* Google Review URL Config */}
          <div className="glass gold p-4 rounded-xl flex flex-wrap items-end gap-3 text-xs">
            <div className="flex-1 min-w-[240px]">
              <label className="text-[11px] text-amber-300 font-semibold block mb-1">
                Google Maps Review Link (Used in {"{{review_url}}"} template)
              </label>
              <input
                type="text"
                value={reviewUrl}
                onChange={(e) => setReviewUrl(e.target.value)}
                placeholder="https://g.page/r/YOUR_STUDIO_REVIEW_LINK/review"
                className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <button
              type="button"
              disabled={savingConfig}
              onClick={() => void handleSaveReviewUrl()}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2"
            >
              <Save className="w-3.5 h-3.5" />
              {savingConfig ? "Saving..." : "Save Review Link"}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Template List */}
            <div className="lg:col-span-4 glass gold p-4 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <strong className="text-xs text-white">Templates ({templates.length})</strong>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextTpl: WaTemplate = {
                        id: `custom-${Date.now().toString(36)}`,
                        name: "New Custom Message",
                        category: "inquiry",
                        body: "Namaste *{{client_name}}* ji!\n\n*{{studio_name}}* ({{studio_phone}})",
                        isCustom: true,
                      };
                      setTemplates((prev) => [nextTpl, ...prev]);
                      setEditingTplId(nextTpl.id);
                    }}
                    className="flex items-center gap-1 rounded-lg border border-amber-400/50 text-amber-200 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResetTemplates()}
                    title="Reset to default templates"
                    className="p-1.5 rounded-lg border border-white/15 text-neutral-300"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditingTplId(t.id)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs ${
                      editingTpl?.id === t.id
                        ? "border-amber-400 bg-amber-500/15 text-white font-semibold"
                        : "border-white/10 bg-black/40 text-neutral-300"
                    }`}
                  >
                    <div className="truncate">{t.name}</div>
                    <div className="text-[10px] muted uppercase">{t.category}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Template Editor */}
            {editingTpl && (
              <div className="lg:col-span-8 glass gold p-4 rounded-xl space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] muted block mb-1">Template Name</label>
                    <input
                      type="text"
                      value={editingTpl.name}
                      onChange={(e) =>
                        setTemplates((prev) =>
                          prev.map((x) =>
                            x.id === editingTpl.id ? { ...x, name: e.target.value } : x
                          )
                        )
                      }
                      className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] muted block mb-1">Category</label>
                    <select
                      value={editingTpl.category}
                      onChange={(e) =>
                        setTemplates((prev) =>
                          prev.map((x) =>
                            x.id === editingTpl.id
                              ? { ...x, category: e.target.value as WaTemplateCategory }
                              : x
                          )
                        )
                      }
                      className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-white"
                    >
                      {WA_CATEGORY_LABELS.filter((c) => c.id !== "all").map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] muted block mb-1.5">
                    Tap Placeholder to Insert Variable
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {WA_PLACEHOLDERS.map((p) => (
                      <button
                        key={p.token}
                        type="button"
                        onClick={() =>
                          setTemplates((prev) =>
                            prev.map((x) =>
                              x.id === editingTpl.id
                                ? { ...x, body: `${x.body} ${p.token}` }
                                : x
                            )
                          )
                        }
                        title={p.desc}
                        className="px-2 py-0.5 rounded border border-amber-500/35 text-amber-200 hover:bg-amber-500/15 text-[10px] font-mono"
                      >
                        {p.token}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] muted block mb-1">Message Body</label>
                  <textarea
                    rows={10}
                    value={editingTpl.body}
                    onChange={(e) =>
                      setTemplates((prev) =>
                        prev.map((x) =>
                          x.id === editingTpl.id ? { ...x, body: e.target.value } : x
                        )
                      )
                    }
                    className="w-full bg-black/60 border border-white/15 rounded-xl p-3 text-white leading-relaxed"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={templates.length <= 1}
                    onClick={() => {
                      if (!window.confirm(`Delete template "${editingTpl.name}"?`)) return;
                      const next = templates.filter((x) => x.id !== editingTpl.id);
                      setTemplates(next);
                      setEditingTplId(next[0]?.id || "");
                      void handleSaveTemplates(next, "Template deleted.");
                    }}
                    className="flex items-center gap-1 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/15 px-3 py-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>

                  <button
                    type="button"
                    disabled={savingTemplates}
                    onClick={() => void handleSaveTemplates()}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingTemplates ? "Saving..." : "Save All Templates"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 3: SENT HISTORY LOG
      ==================================================================== */}
      {tab === "history" && (
        <div className="glass gold p-4 rounded-xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <strong className="text-sm text-white">Sent Follow-up Log ({logs.length})</strong>
              <div className="text-xs muted">
                Tracks every WhatsApp message launched from this Follow-up Center.
              </div>
            </div>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm("Clear sent WhatsApp history log?")) return;
                  const res = await fetch("/api/admin/whatsapp-center", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "clear_logs" }),
                  });
                  if (res.ok) {
                    setLogs([]);
                    notify("Sent log cleared.");
                  }
                }}
                className="rounded-lg border border-red-500/40 text-red-400 px-3 py-1.5 text-xs"
              >
                Clear Log
              </button>
            )}
          </div>

          {logs.length === 0 ? (
            <div className="py-10 text-center text-xs muted">
              Abhi tak is center se koi WhatsApp message log nahi hua hai.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className="p-3 rounded-xl bg-black/45 border border-white/10 flex flex-wrap items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 flex-1 min-w-[220px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-white">{l.contactName}</strong>
                      <span className="text-neutral-400">{l.phone || "No phone"}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                        {l.templateName}
                      </span>
                    </div>
                    <div className="text-[11px] muted line-clamp-2 whitespace-pre-line">
                      {l.messagePreview}
                    </div>
                  </div>
                  <div className="text-right space-y-1.5 shrink-0">
                    <div className="text-[10px] muted inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatWaDate(l.sentAt)}
                    </div>
                    <div>
                      <a
                        href={buildWaUrl(l.phone, l.messagePreview)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15 px-2.5 py-1 text-[10px] font-semibold"
                      >
                        <Send className="w-3 h-3" /> Open Again
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}