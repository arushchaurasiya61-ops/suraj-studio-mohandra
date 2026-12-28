"use client";

import React, { useState, useEffect } from "react";
import { BillingSupabaseSync } from "@/components/BillingSupabaseSync";

// --- TYPES ---
type PipelineStage =
  | "Booked"
  | "Shoot Done"
  | "Selection Pending"
  | "In Editing"
  | "Album Lab"
  | "Ready"
  | "Delivered";

type PaymentMode = "UPI / GPay" | "Cash" | "Bank Transfer" | "Cheque";

interface InvoiceItem {
  desc: string;
  qty: number;
  rate: number;
}

interface PaymentLog {
  date: string;
  amount: number;
  mode: PaymentMode;
  note: string;
}

interface SubEvent {
  name: string;
  date: string;
  time: string;
  venue: string;
  crewName: string;
  crewPhone: string;
}

interface Booking {
  id: string;
  docType: "INVOICE" | "ESTIMATE";
  clientName: string;
  phone: string;
  address: string;
  eventType: string;
  eventDate: string;
  venue: string;
  stage: PipelineStage;
  driveLink: string;
  items: InvoiceItem[];
  gstPercent: number;
  discount: number;
  advancePaid: number;
  paymentMode: PaymentMode;
  paymentLogs: PaymentLog[];
  notes: string;
  lastReminderDate?: string;
  // Pro Photography Studio Extensions
  hddLabel?: string;
  folderPath?: string;
  dataSizeGb?: string;
  includedSheets?: number;
  actualSheets?: number;
  extraSheetRate?: number;
  giftsChecklist?: string[];
  subEvents?: SubEvent[];
}

interface Expense {
  id: string;
  title: string;
  category: string;
  date: string;
  amount: number;
  paidTo: string;
  totalAgreed?: number;
}

interface GearItem {
  id: string;
  name: string;
  category: string;
  status: "In Studio" | "On Shoot" | "In Repair";
  assignedTo: string;
}

interface LeadInquiry {
  id: string;
  clientName: string;
  phone: string;
  eventType: string;
  eventDate: string;
  budget: number;
  status: "New Inquiry" | "Follow-up" | "Converted" | "Lost";
  notes: string;
}

// Pre-built Studio Packages for 1-Click Add
const QUICK_PACKAGES = [
  {
    name: "🥉 Silver Wedding Package",
    items: [
      { desc: "Traditional Photography & Videography (1 Day)", qty: 1, rate: 20000 },
      { desc: "Karizma Album (30 Sheets)", qty: 1, rate: 7000 },
    ],
  },
  {
    name: "🥇 Gold Candid + Cinematic",
    items: [
      { desc: "Candid Photography + Cinematic Teaser & Full Film", qty: 1, rate: 45000 },
      { desc: "Drone Aerial Coverage", qty: 1, rate: 6000 },
      { desc: "Premium Acrylic Album (40 Sheets)", qty: 1, rate: 12000 },
    ],
  },
  {
    name: "💑 Pre-Wedding Shoot",
    items: [
      { desc: "Pre-Wedding Candid Photos + 3 Min Cinematic Song", qty: 1, rate: 18000 },
      { desc: "Drone Reel Shoot", qty: 1, rate: 4000 },
    ],
  },
];

const DEFAULT_GIFTS = [
  "Photo Frame 12x18",
  "Table Calendar",
  "64GB Pendrive",
  "Instagram Reel",
  "Mini Pocket Book",
];

export default function SurajStudioBillingERP() {
  // --- AUTH STATE ---
  const [isUnlocked, setIsUnlocked] = useState(true);
  const [pin, setPin] = useState("");
  const [authError, setAuthError] = useState("");
  const SECRET_PIN = "suraj@2026";

  // --- NAVIGATION ---
  const [activeTab, setActiveTab] = useState<
    | "dashboard"
    | "whatsapp"
    | "pipeline"
    | "calendar"
    | "billing"
    | "leads"
    | "expenses"
    | "gear"
    | "settings"
  >("dashboard");

  // --- SAVE NOTIFICATION BANNER ---
  const [saveToast, setSaveToast] = useState("");

  // --- STUDIO SETTINGS ---
  const [studioName, setStudioName] = useState("SURAJ STUDIO MOHANDRA");
  const [studioTagline, setStudioTagline] = useState(
    "Wedding Photography • Cinematic Films • Drone & Album Lab"
  );
  const [studioPhone, setStudioPhone] = useState("+91 9752579532");
  const [studioAddress, setStudioAddress] = useState("Mohandra, Panna, Madhya Pradesh");
  const [studioGstin, setStudioGstin] = useState("");
  const [studioLogo, setStudioLogo] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [invoicePrefix, setInvoicePrefix] = useState("INV-");
  const [upiId, setUpiId] = useState("");
  const [includeAmountInQr, setIncludeAmountInQr] = useState(false);
  const [termsText, setTermsText] = useState(
    "1. 50% Advance mandatory for booking confirmation.\n2. Remaining balance to be cleared before raw data/album delivery.\n3. Photo selection must be completed within 15 days of shoot."
  );

  // --- WHATSAPP AUTOMATION SETTINGS ---
  const [autoTriggerOnSave, setAutoTriggerOnSave] = useState(true);
  const [autoTriggerOnStageChange, setAutoTriggerOnStageChange] = useState(true);
  const [waApiWebhookUrl, setWaApiWebhookUrl] = useState("");
  const [waApiToken, setWaApiToken] = useState("");

  // --- FILTERS ---
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("ALL");

  // --- MAIN DATA ---
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [gearList, setGearList] = useState<GearItem[]>([]);
  const [leads, setLeads] = useState<LeadInquiry[]>([]);

  // --- BILLING FORM STATE ---
  const [editId, setEditId] = useState<string | null>(null);
  const [docType, setDocType] = useState<"INVOICE" | "ESTIMATE">("INVOICE");
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [eventType, setEventType] = useState("Wedding Photography & Cinematic");
  const [eventDate, setEventDate] = useState("");
  const [venue, setVenue] = useState("");
  const [stage, setStage] = useState<PipelineStage>("Booked");
  const [driveLink, setDriveLink] = useState("");
  const [items, setItems] = useState<InvoiceItem[]>([
    { desc: "Candid Photography + Cinematic Video", qty: 1, rate: 35000 },
    { desc: "Karizma Album (40 Sheets High Gloss)", qty: 1, rate: 10000 },
  ]);
  const [gstPercent, setGstPercent] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [advancePaid, setAdvancePaid] = useState(15000);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI / GPay");
  const [paymentLogs, setPaymentLogs] = useState<PaymentLog[]>([]);
  const [newInstallmentAmt, setNewInstallmentAmt] = useState("");
  const [newInstallmentNote, setNewInstallmentNote] = useState("");
  const [notes, setNotes] = useState("");

  // Pro Studio Form Fields (HDD, Album Sheets, Gifts, Sub-Events)
  const [hddLabel, setHddLabel] = useState("");
  const [folderPath, setFolderPath] = useState("");
  const [dataSizeGb, setDataSizeGb] = useState("");
  const [includedSheets, setIncludedSheets] = useState(40);
  const [actualSheets, setActualSheets] = useState(40);
  const [extraSheetRate, setExtraSheetRate] = useState(250);
  const [giftsChecklist, setGiftsChecklist] = useState<string[]>(["Photo Frame 12x18"]);
  const [subEvents, setSubEvents] = useState<SubEvent[]>([]);
  const [subEventName, setSubEventName] = useState("Haldi & Mehendi");
  const [subEventDate, setSubEventDate] = useState("");
  const [subEventTime, setSubEventTime] = useState("10:00 AM");
  const [subEventVenue, setSubEventVenue] = useState("");
  const [subEventCrew, setSubEventCrew] = useState("");
  const [subEventCrewPhone, setSubEventCrewPhone] = useState("");

  // --- EXPENSE & KHATA FORM STATE ---
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("Album Printing Lab");
  const [expDate, setExpDate] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expTotalAgreed, setExpTotalAgreed] = useState("");
  const [expPaidTo, setExpPaidTo] = useState("");

  // --- GEAR FORM STATE ---
  const [gearName, setGearName] = useState("");
  const [gearCategory, setGearCategory] = useState("Camera Body");
  const [gearStatus, setGearStatus] = useState<"In Studio" | "On Shoot" | "In Repair">("In Studio");
  const [gearAssignedTo, setGearAssignedTo] = useState("");

  // --- LEAD / INQUIRY FORM STATE ---
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEvent, setLeadEvent] = useState("Wedding Shoot Package");
  const [leadDate, setLeadDate] = useState("");
  const [leadBudget, setLeadBudget] = useState("");
  const [leadNotes, setLeadNotes] = useState("");

  const showToastMsg = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(""), 4000);
  };

  // --- INITIAL LOAD ---
  useEffect(() => {
    if (sessionStorage.getItem("suraj_admin_unlocked") === "true") {
      setIsUnlocked(true);
    }

    const today = new Date().toISOString().split("T")[0];
    setEventDate(today);
    setExpDate(today);
    setSubEventDate(today);
    setLeadDate(today);

    const savedBookings = localStorage.getItem("suraj_studio_bookings_v2");
    const savedExpenses = localStorage.getItem("suraj_studio_expenses_v2");
    const savedGear = localStorage.getItem("suraj_studio_gear_v2");
    const savedLeads = localStorage.getItem("suraj_studio_leads_v2");
    const savedSettings = localStorage.getItem("suraj_studio_settings_v2");

    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        if (parsed.studioName) setStudioName(parsed.studioName);
        if (parsed.studioTagline) setStudioTagline(parsed.studioTagline);
        if (parsed.studioPhone) setStudioPhone(parsed.studioPhone);
        if (parsed.studioAddress) setStudioAddress(parsed.studioAddress);
        if (parsed.studioGstin) setStudioGstin(parsed.studioGstin);
        if (parsed.upiId) setUpiId(parsed.upiId);
        if (typeof parsed.includeAmountInQr === "boolean") setIncludeAmountInQr(parsed.includeAmountInQr);
        if (parsed.termsText) setTermsText(parsed.termsText);
        if (typeof parsed.autoTriggerOnSave === "boolean") setAutoTriggerOnSave(parsed.autoTriggerOnSave);
        if (typeof parsed.autoTriggerOnStageChange === "boolean") setAutoTriggerOnStageChange(parsed.autoTriggerOnStageChange);
        if (parsed.waApiWebhookUrl) setWaApiWebhookUrl(parsed.waApiWebhookUrl);
        if (parsed.waApiToken) setWaApiToken(parsed.waApiToken);
      } catch (e) {
        console.error("Settings load error:", e);
      }
    }

    if (savedBookings) {
      try {
        setBookings(JSON.parse(savedBookings));
      } catch {
        setBookings([]);
      }
    } else {
      const sample: Booking[] = [
        {
          id: "INV-1001",
          docType: "INVOICE",
          clientName: "Rahul & Priya Wedding",
          phone: "9876543210",
          address: "Muhandra, MP",
          eventType: "Wedding Photography & Cinematic",
          eventDate: today,
          venue: "Royal Palace Garden",
          stage: "In Editing",
          driveLink: "https://drive.google.com/",
          items: [
            { desc: "Full Wedding Candid + Drone + Video", qty: 1, rate: 55000 },
            { desc: "Premium Acrylic Album (45 Sheets)", qty: 1, rate: 12000 },
          ],
          gstPercent: 0,
          discount: 2000,
          advancePaid: 40000,
          paymentMode: "UPI / GPay",
          paymentLogs: [
            { date: today, amount: 20000, mode: "UPI / GPay", note: "Booking Advance" },
            { date: today, amount: 20000, mode: "Cash", note: "Shoot Day Payment" },
          ],
          notes: "Deliver reel within 5 days.",
          hddLabel: "WD Hard Disk #2",
          folderPath: "D:/2026_Weddings/Rahul_Priya",
          dataSizeGb: "165 GB",
          includedSheets: 40,
          actualSheets: 45,
          extraSheetRate: 250,
          giftsChecklist: ["Photo Frame 12x18", "64GB Pendrive", "Instagram Reel"],
          subEvents: [
            {
              name: "Haldi & Sangeet",
              date: today,
              time: "04:00 PM",
              venue: "Royal Palace",
              crewName: "Aman (Candid + Drone)",
              crewPhone: "9876543210",
            },
          ],
        },
      ];
      setBookings(sample);
      localStorage.setItem("suraj_studio_bookings_v2", JSON.stringify(sample));
    }

    if (savedExpenses) {
      try {
        setExpenses(JSON.parse(savedExpenses));
      } catch {
        setExpenses([]);
      }
    } else {
      const sampleExp: Expense[] = [
        {
          id: "EXP-1",
          title: "Drone Operator Freelancer Payout",
          category: "Freelancer Payout",
          date: today,
          amount: 4500,
          totalAgreed: 6000,
          paidTo: "Aman Drone Pilot",
        },
      ];
      setExpenses(sampleExp);
      localStorage.setItem("suraj_studio_expenses_v2", JSON.stringify(sampleExp));
    }

    if (savedGear) {
      try {
        setGearList(JSON.parse(savedGear));
      } catch {
        setGearList([]);
      }
    } else {
      const sampleGear: GearItem[] = [
        { id: "G-1", name: "Sony A7M4 + 24-70mm GM", category: "Camera Body", status: "In Studio", assignedTo: "Suraj" },
        { id: "G-2", name: "DJI Air 3 Drone Combo", category: "Drone", status: "On Shoot", assignedTo: "Aman" },
        { id: "G-3", name: "Godox AD200 Pro Flash (x2)", category: "Lighting", status: "In Studio", assignedTo: "Studio" },
      ];
      setGearList(sampleGear);
      localStorage.setItem("suraj_studio_gear_v2", JSON.stringify(sampleGear));
    }

    if (savedLeads) {
      try {
        setLeads(JSON.parse(savedLeads));
      } catch {
        setLeads([]);
      }
    } else {
      const sampleLeads: LeadInquiry[] = [
        {
          id: "LEAD-1",
          clientName: "Deepak Tiwari",
          phone: "9123456789",
          eventType: "Full Wedding + Pre-Wedding",
          eventDate: today,
          budget: 55000,
          status: "Follow-up",
          notes: "Wants acrylic album sample on Sunday",
        },
      ];
      setLeads(sampleLeads);
      localStorage.setItem("suraj_studio_leads_v2", JSON.stringify(sampleLeads));
    }
  }, []);

  // --- SYNC MASTER STUDIO SETTINGS & CLOUD ERP DATA ---
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/billing/sync", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const s = data.studioSettings;
        if (s?.profile) {
          if (s.profile.studioName) setStudioName(s.profile.studioName.toUpperCase());
          if (s.profile.tagline) setStudioTagline(s.profile.tagline);
          if (s.profile.phone1) setStudioPhone("+91 " + s.profile.phone1.replace(/^\+?91/, ""));
          if (s.profile.address) setStudioAddress(s.profile.address);
          if (s.profile.logoDataUrl) setStudioLogo(s.profile.logoDataUrl);
        }
        if (s?.billing) {
          if (s.billing.upiId) setUpiId(s.billing.upiId);
          if (s.billing.gstin) setStudioGstin(s.billing.gstin);
          if (s.billing.bankName) setBankName(s.billing.bankName);
          if (s.billing.accountNumber) setAccountNumber(s.billing.accountNumber);
          if (s.billing.ifscCode) setIfscCode(s.billing.ifscCode);
          if (s.billing.invoicePrefix) setInvoicePrefix(s.billing.invoicePrefix);
          if (s.billing.terms) setTermsText(s.billing.terms);
        }
        const c = data.cloudData;
        if (c && !localStorage.getItem("suraj_studio_bookings_v2")) {
          if (Array.isArray(c.bookings) && c.bookings.length > 0) {
            setBookings(c.bookings);
            localStorage.setItem("suraj_studio_bookings_v2", JSON.stringify(c.bookings));
          }
          if (Array.isArray(c.expenses)) {
            setExpenses(c.expenses);
            localStorage.setItem("suraj_studio_expenses_v2", JSON.stringify(c.expenses));
          }
          if (Array.isArray(c.gearList)) {
            setGearList(c.gearList);
            localStorage.setItem("suraj_studio_gear_v2", JSON.stringify(c.gearList));
          }
          if (Array.isArray(c.leads)) {
            setLeads(c.leads);
            localStorage.setItem("suraj_studio_leads_v2", JSON.stringify(c.leads));
          }
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const syncErpToCloud = (next?: {
    bookings?: Booking[];
    expenses?: Expense[];
    gearList?: GearItem[];
    leads?: LeadInquiry[];
  }) => {
    void fetch("/api/admin/billing/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookings: next?.bookings ?? bookings,
        expenses: next?.expenses ?? expenses,
        gearList: next?.gearList ?? gearList,
        leads: next?.leads ?? leads,
      }),
    }).catch(() => {});
  };

  const formatIndianDate = (iso: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || "").trim());
    if (!m) return iso || "-";
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return m[3] + " " + (months[Number(m[2]) - 1] || m[2]) + " " + m[1];
  };

  // --- STORAGE HELPERS ---
  const saveBookingsToStorage = (updated: Booking[]) => {
    setBookings(updated);
    localStorage.setItem("suraj_studio_bookings_v2", JSON.stringify(updated)); syncErpToCloud({ bookings: updated });
  };

  const saveExpensesToStorage = (updated: Expense[]) => {
    setExpenses(updated);
    localStorage.setItem("suraj_studio_expenses_v2", JSON.stringify(updated)); syncErpToCloud({ expenses: updated });
  };

  const saveGearToStorage = (updated: GearItem[]) => {
    setGearList(updated);
    localStorage.setItem("suraj_studio_gear_v2", JSON.stringify(updated)); syncErpToCloud({ gearList: updated });
  };

  const saveLeadsToStorage = (updated: LeadInquiry[]) => {
    setLeads(updated);
    localStorage.setItem("suraj_studio_leads_v2", JSON.stringify(updated)); syncErpToCloud({ leads: updated });
  };

  const saveSettingsToStorage = () => {
    const data = {
      studioName,
      studioTagline,
      studioPhone,
      studioAddress,
      studioGstin,
      upiId: upiId.trim(),
      includeAmountInQr,
      termsText,
      autoTriggerOnSave,
      autoTriggerOnStageChange,
      waApiWebhookUrl,
      waApiToken,
    };
    localStorage.setItem("suraj_studio_settings_v2", JSON.stringify(data));
    showToastMsg("✅ Studio Settings & UPI QR Save ho gayi!");
    alert("✅ Studio Settings & UPI QR Save ho gayi!");
  };

  // --- FULL JSON BACKUP & RESTORE (FOR PC TO PHONE SYNC) ---
  const handleDownloadFullBackup = () => {
    const fullBackup = {
      bookings,
      expenses,
      gearList,
      leads,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(fullBackup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Suraj_Studio_Full_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToastMsg("📦 Full Studio Backup Downloaded!");
  };

  const handleRestoreFullBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed.bookings)) saveBookingsToStorage(parsed.bookings);
        if (Array.isArray(parsed.expenses)) saveExpensesToStorage(parsed.expenses);
        if (Array.isArray(parsed.gearList)) saveGearToStorage(parsed.gearList);
        if (Array.isArray(parsed.leads)) saveLeadsToStorage(parsed.leads);
        alert("🎉 Studio Backup सफलतापूर्वक Restore ho gaya!");
      } catch {
        alert("❌ Invalid backup file!");
      }
    };
    reader.readAsText(file);
  };

  // --- CALCULATIONS ---
  const calcBookingTotals = (b: {
    items: InvoiceItem[];
    gstPercent: number;
    discount: number;
    advancePaid: number;
  }) => {
    const subTotal = b.items.reduce(
      (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.rate) || 0),
      0
    );
    const gstAmount = Math.round((subTotal * (Number(b.gstPercent) || 0)) / 100);
    const grandTotal = Math.max(0, subTotal + gstAmount - (Number(b.discount) || 0));
    const balanceDue = Math.max(0, grandTotal - (Number(b.advancePaid) || 0));
    return { subTotal, gstAmount, grandTotal, balanceDue };
  };

  const currentTotals = calcBookingTotals({
    items,
    gstPercent,
    discount,
    advancePaid,
  });

  // Extra Album Sheets Auto-Add to Bill Items
  const extraSheetsCount = Math.max(0, Number(actualSheets) - Number(includedSheets));
  const extraSheetsCost = extraSheetsCount * (Number(extraSheetRate) || 0);

  const handleAddExtraSheetsToBill = () => {
    if (extraSheetsCount <= 0) {
      alert("Actual sheets included sheets se zyada honi chahiye!");
      return;
    }
    setItems([
      ...items,
      {
        desc: `Extra Album Sheets (${extraSheetsCount} Extra Sheets @ ₹${extraSheetRate}/sheet)`,
        qty: extraSheetsCount,
        rate: Number(extraSheetRate),
      },
    ]);
    showToastMsg(`➕ ${extraSheetsCount} Extra Sheets (₹${extraSheetsCost}) Bill mein jud gayi!`);
  };

  // --- 100% WORKING NPCI STANDARD UPI QR GENERATOR ---
  const getUpiAndQrForAmount = (amount: number, billId: string) => {
    const cleanUpi = upiId.trim();
    const cleanName = studioName.replace(/[^a-zA-Z0-9 ]/g, "").trim() || "Suraj Studio";

    const amtParam =
      includeAmountInQr && amount > 0 ? `&am=${Number(amount).toFixed(2)}` : "";

    const upiDeepLink = `upi://pay?pa=${cleanUpi}&pn=${encodeURIComponent(
      cleanName
    )}${amtParam}&cu=INR`;

    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&ecc=M&margin=10&data=${encodeURIComponent(
      upiDeepLink
    )}`;

    return { upiDeepLink, qrImageUrl };
  };

  // --- WHATSAPP AUTOMATION ENGINE (PENDING AMOUNT + QR CODE) ---
  const sendAutomatedPaymentReminder = async (
    b: Booking,
    mode: "GENTLE" | "READY_DELIVERY" | "URGENT" = "GENTLE"
  ) => {
    const t = calcBookingTotals(b);
    const cleanPhone = (b.phone || "").replace(/\D/g, "");
    const num = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    const { upiDeepLink, qrImageUrl } = getUpiAndQrForAmount(t.balanceDue, b.id);

    let headerLine = `Namaste *${b.clientName}* ji 🙏,`;
    if (mode === "READY_DELIVERY") {
      headerLine = `🎉 *Good News ${b.clientName} ji!* Aapke *${b.eventType}* ka kaam/album *Ready for Delivery* hai!`;
    } else if (mode === "URGENT") {
      headerLine = `🔔 *Payment Reminder:* Namaste *${b.clientName}* ji, aapke shoot ka balance payment abhi pending hai.`;
    }

    const installmentLines =
      b.paymentLogs && b.paymentLogs.length > 0
        ? `\n*Part-Payments Received:*\n` +
          b.paymentLogs
            .map(
              (l, idx) =>
                `  ${idx + 1}. ${l.date}: ₹${Number(l.amount).toLocaleString("en-IN")} (${l.mode}${l.note ? ` - ${l.note}` : ""})`
            )
            .join("\n") +
          `\n`
        : "\n";

    const plainTextMessage =
      `*📸 ${studioName}*\n` +
      `--------------------------------\n` +
      `${headerLine}\n\n` +
      `🧾 *Bill No:* ${b.id}\n` +
      `📅 *Event Date:* ${b.eventDate}\n` +
      `📌 *Work Status:* ${b.stage}\n\n` +
      `💰 *Grand Total:* ₹${t.grandTotal.toLocaleString("en-IN")}` +
      `${installmentLines}` +
      `✅ *Total Paid:* ₹${b.advancePaid.toLocaleString("en-IN")}\n` +
      `⏳ *PENDING BALANCE:* *₹${t.balanceDue.toLocaleString("en-IN")}*\n` +
      `--------------------------------\n` +
      `💳 *UPI ID:* ${upiId.trim()}\n\n` +
      `🔳 *Scan UPI QR Code to Pay ₹${t.balanceDue.toLocaleString("en-IN")}:*\n` +
      `${qrImageUrl}\n\n` +
      (b.driveLink ? `📂 *Photos Drive Link:* ${b.driveLink}\n\n` : "") +
      `Kripya upar diye gaye QR code ya UPI ID par ₹${t.balanceDue.toLocaleString(
        "en-IN"
      )} pay karke screenshot bhej dein. Dhanyawad! 🙏`;

    const today = new Date().toISOString().split("T")[0];
    let currentList: Booking[] = [];
    try {
      const raw = localStorage.getItem("suraj_studio_bookings_v2");
      currentList = raw ? JSON.parse(raw) : [...bookings];
    } catch {
      currentList = [...bookings];
    }

    const updatedBookings = currentList.map((item) =>
      item.id === b.id ? { ...item, lastReminderDate: today } : item
    );
    saveBookingsToStorage(updatedBookings);

    if (waApiWebhookUrl.trim()) {
      try {
        await fetch(waApiWebhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: waApiToken,
            to: num,
            clientName: b.clientName,
            billId: b.id,
            pendingAmount: t.balanceDue,
            qrImage: qrImageUrl,
            upiLink: upiDeepLink,
            message: plainTextMessage,
          }),
        });
        alert(`🤖 Auto-WhatsApp + QR Code sent to ${b.clientName} (${num}) via API!`);
        return;
      } catch (err) {
        console.error("Webhook failed, falling back to WhatsApp Direct:", err);
      }
    }

    const encodedMsg = encodeURIComponent(plainTextMessage);
    window.open(`https://wa.me/${num}?text=${encodedMsg}`, "_blank");
  };

  // Send Crew Duty Call Sheet on WhatsApp
  const handleSendCrewWhatsAppDuty = (b: Booking, ev: SubEvent) => {
    const cleanPhone = (ev.crewPhone || "").replace(/\D/g, "");
    const num = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    const msg =
      `*🎬 SHOOT DUTY SHEET - ${studioName}*\n` +
      `--------------------------------\n` +
      `👤 *Cameraman/Crew:* ${ev.crewName}\n` +
      `🎉 *Client:* ${b.clientName} (${b.id})\n` +
      `📞 *Client Phone:* ${b.phone}\n` +
      `📌 *Function:* ${ev.name}\n` +
      `📅 *Date & Time:* ${ev.date} at ${ev.time}\n` +
      `📍 *Venue:* ${ev.venue || b.venue || "As per client"}\n` +
      `--------------------------------\n` +
      `Kripya time se 30 min pehle venue par pahunchein! 📸`;

    window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  // Dashboard Metrics
  const invoiceList = bookings.filter((b) => b.docType === "INVOICE");
  const estimateList = bookings.filter((b) => b.docType === "ESTIMATE");
  const pendingClientsList = bookings.filter(
    (b) => b.docType === "INVOICE" && calcBookingTotals(b).balanceDue > 0
  );
  const totalRevenue = invoiceList.reduce((s, b) => s + calcBookingTotals(b).grandTotal, 0);
  const totalCollected = invoiceList.reduce((s, b) => s + (Number(b.advancePaid) || 0), 0);
  const totalPending = invoiceList.reduce((s, b) => s + calcBookingTotals(b).balanceDue, 0);
  const totalExp = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const netProfit = totalCollected - totalExp;

  // Detect Double Booked Dates
  const dateCounts: Record<string, number> = {};
  bookings.forEach((b) => {
    if (b.eventDate) dateCounts[b.eventDate] = (dateCounts[b.eventDate] || 0) + 1;
  });

  // --- HANDLERS ---
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === SECRET_PIN) {
      sessionStorage.setItem("suraj_admin_unlocked", "true");
      setIsUnlocked(true);
      setAuthError("");
    } else {
      setAuthError("❌ Galat Password! Sirf Suraj Studio Admin hi khol sakte hain.");
      setPin("");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("suraj_admin_unlocked");
    setIsUnlocked(false);
  };

  // --- RELIABLE SAVE BOOKING FUNCTION ---
  const handleSaveBooking = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();

    if (!clientName.trim()) {
      alert("⚠️ Kripya Client ka Naam zaroor daalein!");
      return;
    }

    const cleanInvPre = (invoicePrefix || "INV-").replace(/-+$/, "") || "INV";
    const prefix = docType === "ESTIMATE" ? "EST" : cleanInvPre;
    const oldId = editId;
    let id = editId;

    if (!id) {
      id = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
    } else if (docType === "INVOICE" && id.startsWith("EST-")) {
      id = id.replace("EST-", "INV-");
    } else if (docType === "ESTIMATE" && id.startsWith("INV-")) {
      id = id.replace("INV-", "EST-");
    }

    const cleanItems = items.map((it) => ({
      desc: it.desc || "Photography Service",
      qty: Number(it.qty) || 1,
      rate: Number(it.rate) || 0,
    }));

    const newRecord: Booking = {
      id,
      docType,
      clientName: clientName.trim(),
      phone: phone.trim(),
      address,
      eventType,
      eventDate: eventDate || new Date().toISOString().split("T")[0],
      venue,
      stage,
      driveLink: driveLink.trim(),
      items: cleanItems,
      gstPercent: Number(gstPercent) || 0,
      discount: Number(discount) || 0,
      advancePaid: Number(advancePaid) || 0,
      paymentMode,
      paymentLogs,
      notes,
      hddLabel,
      folderPath,
      dataSizeGb,
      includedSheets: Number(includedSheets) || 40,
      actualSheets: Number(actualSheets) || 40,
      extraSheetRate: Number(extraSheetRate) || 250,
      giftsChecklist,
      subEvents,
    };

    let currentList: Booking[] = [];
    try {
      const raw = localStorage.getItem("suraj_studio_bookings_v2");
      currentList = raw ? JSON.parse(raw) : [...bookings];
    } catch {
      currentList = [...bookings];
    }

    const existingIndex = oldId ? currentList.findIndex((b) => b.id === oldId) : -1;
    let updated: Booking[];

    if (existingIndex >= 0) {
      updated = [...currentList];
      updated[existingIndex] = newRecord;
    } else {
      updated = [newRecord, ...currentList];
    }

    saveBookingsToStorage(updated);
    setEditId(id);
    showToastMsg(`✅ Bill ${id} (${clientName}) Save ho gaya!`);

    const totals = calcBookingTotals(newRecord);
    if (autoTriggerOnSave && totals.balanceDue > 0 && phone.trim().length >= 10) {
      const ask = window.confirm(
        `✅ ${id} Save ho gaya!\n\nClient ka ₹${totals.balanceDue.toLocaleString(
          "en-IN"
        )} pending hai. Kya abhi WhatsApp par Bill + QR Code bhejein?`
      );
      if (ask) {
        sendAutomatedPaymentReminder(newRecord, "GENTLE");
      }
    } else {
      alert(`✅ ${id} (${clientName}) सफलतापूर्वक Save ho gaya!`);
    }
  };

  const handleStageUpdateWithAutomation = (b: Booking, newStage: PipelineStage) => {
    const updatedBooking = { ...b, stage: newStage };
    const updatedList = bookings.map((item) =>
      item.id === b.id ? updatedBooking : item
    );
    saveBookingsToStorage(updatedList);
    showToastMsg(`✅ ${b.clientName} stage updated to ${newStage}`);

    const t = calcBookingTotals(updatedBooking);
    if (
      autoTriggerOnStageChange &&
      t.balanceDue > 0 &&
      (newStage === "Ready" || newStage === "Selection Pending" || newStage === "Album Lab")
    ) {
      sendAutomatedPaymentReminder(
        updatedBooking,
        newStage === "Ready" ? "READY_DELIVERY" : "GENTLE"
      );
    }
  };

  const handleLoadBooking = (b: Booking) => {
    setEditId(b.id);
    setDocType(b.docType);
    setClientName(b.clientName);
    setPhone(b.phone);
    setAddress(b.address || "");
    setEventType(b.eventType);
    setEventDate(b.eventDate);
    setVenue(b.venue || "");
    setStage(b.stage);
    setDriveLink(b.driveLink);
    setItems(b.items);
    setGstPercent(b.gstPercent);
    setDiscount(b.discount);
    setAdvancePaid(b.advancePaid);
    setPaymentMode(b.paymentMode || "UPI / GPay");
    setPaymentLogs(b.paymentLogs || []);
    setNotes(b.notes || "");
    setHddLabel(b.hddLabel || "");
    setFolderPath(b.folderPath || "");
    setDataSizeGb(b.dataSizeGb || "");
    setIncludedSheets(b.includedSheets ?? 40);
    setActualSheets(b.actualSheets ?? 40);
    setExtraSheetRate(b.extraSheetRate ?? 250);
    setGiftsChecklist(b.giftsChecklist || []);
    setSubEvents(b.subEvents || []);
    setActiveTab("billing");
  };

  const handleConvertEstimateToInvoice = (b: Booking) => {
    const newId = b.id.replace("EST-", "INV-");
    const converted: Booking = {
      ...b,
      id: newId,
      docType: "INVOICE",
    };
    const updated = bookings.map((item) => (item.id === b.id ? converted : item));
    saveBookingsToStorage(updated);
    handleLoadBooking(converted);
    showToastMsg(`🎉 ${b.id} converted to ${newId}`);
  };

  const handleDeleteBooking = (id: string) => {
    if (!window.confirm(`Kya aap sach mein ${id} ko delete karna chahte hain?`)) return;
    saveBookingsToStorage(bookings.filter((b) => b.id !== id));
    if (editId === id) handleResetForm();
    showToastMsg(`🗑️ ${id} deleted`);
  };

  const handleAddInstallment = () => {
    const amt = Number(newInstallmentAmt);
    if (!amt || amt <= 0) {
      alert("Kripya Part-Payment ka amount daalein!");
      return;
    }
    const today = new Date().toISOString().split("T")[0];
    const newLog: PaymentLog = {
      date: today,
      amount: amt,
      mode: paymentMode,
      note: newInstallmentNote || "Part Payment",
    };
    const updatedLogs = [...paymentLogs, newLog];
    const newTotalPaid = Number(advancePaid) + amt;

    setPaymentLogs(updatedLogs);
    setAdvancePaid(newTotalPaid);
    setNewInstallmentAmt("");
    setNewInstallmentNote("");

    if (editId) {
      const updatedList = bookings.map((b) =>
        b.id === editId
          ? { ...b, paymentLogs: updatedLogs, advancePaid: newTotalPaid }
          : b
      );
      saveBookingsToStorage(updatedList);
      showToastMsg(`✅ ₹${amt.toLocaleString("en-IN")} Part-Payment jud gaya aur save ho gaya!`);
    }
  };

  const handleRemoveInstallment = (indexToRemove: number) => {
    const removedLog = paymentLogs[indexToRemove];
    const updatedLogs = paymentLogs.filter((_, i) => i !== indexToRemove);
    const newTotalPaid = removedLog
      ? Math.max(0, Number(advancePaid) - Number(removedLog.amount))
      : Number(advancePaid);

    setPaymentLogs(updatedLogs);
    setAdvancePaid(newTotalPaid);

    if (editId) {
      const updatedList = bookings.map((b) =>
        b.id === editId
          ? { ...b, paymentLogs: updatedLogs, advancePaid: newTotalPaid }
          : b
      );
      saveBookingsToStorage(updatedList);
    }
  };

  const handleAddSubEvent = () => {
    if (!subEventName.trim()) return;
    const newSub: SubEvent = {
      name: subEventName,
      date: subEventDate || eventDate,
      time: subEventTime,
      venue: subEventVenue || venue,
      crewName: subEventCrew || "Studio Team",
      crewPhone: subEventCrewPhone,
    };
    setSubEvents([...subEvents, newSub]);
    setSubEventName("");
    setSubEventCrew("");
    setSubEventCrewPhone("");
  };

  const toggleGiftItem = (gift: string) => {
    if (giftsChecklist.includes(gift)) {
      setGiftsChecklist(giftsChecklist.filter((g) => g !== gift));
    } else {
      setGiftsChecklist([...giftsChecklist, gift]);
    }
  };

  const handleResetForm = () => {
    setEditId(null);
    setDocType("INVOICE");
    setClientName("");
    setPhone("");
    setAddress("");
    setVenue("");
    setDriveLink("");
    setItems([{ desc: "Wedding Photography Package", qty: 1, rate: 25000 }]);
    setGstPercent(0);
    setDiscount(0);
    setAdvancePaid(0);
    setPaymentLogs([]);
    setNotes("");
    setHddLabel("");
    setFolderPath("");
    setDataSizeGb("");
    setIncludedSheets(40);
    setActualSheets(40);
    setGiftsChecklist(["Photo Frame 12x18"]);
    setSubEvents([]);
  };

  const handleWhatsAppShare = (b: Booking) => {
    const t = calcBookingTotals(b);
    if (t.balanceDue > 0) {
      sendAutomatedPaymentReminder(b, b.stage === "Ready" ? "READY_DELIVERY" : "GENTLE");
      return;
    }
    const cleanPhone = (b.phone || "").replace(/\D/g, "");
    const num = cleanPhone.length === 10 ? "91" + cleanPhone : cleanPhone;
    const plainMsg = [
      "*" + studioName + "*",
      "--------------------------",
      "Namaste *" + b.clientName + "* ji,",
      "Aapke *" + b.eventType + "* (" + b.id + ") ki details:",
      "",
      "Event Date: " + formatIndianDate(b.eventDate),
      "Work Status: " + b.stage,
      "Total Package: \u20B9" + t.grandTotal.toLocaleString("en-IN"),
      "Paid Amount: \u20B9" + b.advancePaid.toLocaleString("en-IN"),
      "Balance Due: \u20B90 (Fully Paid)",
      b.driveLink ? "\nPhotos Drive Link: " + b.driveLink : "",
      "\nDhanyawad!",
    ].filter(Boolean).join("\n");
    window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(plainMsg), "_blank");
  };

  // --- 100% CLEAN SINGLE-PAGE A4 PRINT / PDF FUNCTION ---
  const handlePrintCleanInvoice = () => {
    const printElement = document.getElementById("printable-invoice-area");
    if (!printElement) return;
    const printWindow = window.open("", "_blank", "width=920,height=900");
    if (!printWindow) {
      alert("Pop-up blocked! Kripya browser mein pop-up allow karein.");
      return;
    }
    const docTitle = (editId || "Invoice") + " - " + (clientName || studioName);
    const html = [
      "<!DOCTYPE html><html><head><meta charset=\"utf-8\" />",
      "<title>" + docTitle + "</title>",
      "<script src=\"https://cdn.tailwindcss.com\"><\/script>",
      "<style>@page{size:A4 portrait;margin:10mm;}*{box-sizing:border-box;}body{background:#fff!important;color:#18181b!important;font-family:ui-sans-serif,system-ui,sans-serif;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;margin:0;padding:0;}table{border-collapse:collapse;width:100%;}</style>",
      "</head><body class=\"p-4 bg-white\"><div class=\"max-w-[210mm] mx-auto bg-white\">",
      printElement.innerHTML,
      "</div><script>",
      "function triggerPrintWhenReady(){var imgs=Array.prototype.slice.call(document.images||[]);var pending=imgs.filter(function(i){return !i.complete;});if(pending.length===0){setTimeout(function(){window.focus();window.print();},450);return;}var done=0;var check=function(){done++;if(done>=pending.length){setTimeout(function(){window.focus();window.print();},350);}};pending.forEach(function(img){img.addEventListener(\"load\",check);img.addEventListener(\"error\",check);});setTimeout(function(){window.focus();window.print();},3500);}window.onload=triggerPrintWhenReady;",
      "<\/script></body></html>"
    ].join("");
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Export CSV (CA / Excel)
  const handleExportCSV = () => {
    const headers = [
      "Bill ID",
      "Type",
      "Client Name",
      "Phone",
      "Event",
      "Date",
      "Stage",
      "HDD Backup",
      "Total Amount",
      "Advance Paid",
      "Balance Due",
    ];
    const rows = bookings.map((b) => {
      const t = calcBookingTotals(b);
      return [
        b.id,
        b.docType,
        `"${b.clientName}"`,
        b.phone,
        `"${b.eventType}"`,
        b.eventDate,
        b.stage,
        `"${b.hddLabel || "-"}"`,
        t.grandTotal,
        b.advancePaid,
        t.balanceDue,
      ].join(",");
    });
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Suraj_Studio_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle || !expAmount) return;
    const newExp: Expense = {
      id: "EXP-" + Date.now(),
      title: expTitle,
      category: expCategory,
      date: expDate,
      amount: Number(expAmount),
      totalAgreed: Number(expTotalAgreed) || Number(expAmount),
      paidTo: expPaidTo,
    };
    saveExpensesToStorage([newExp, ...expenses]);
    setExpTitle("");
    setExpAmount("");
    setExpTotalAgreed("");
    setExpPaidTo("");
    showToastMsg("✅ Expense & Khata recorded!");
  };

  const handleAddGear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gearName) return;
    const newGear: GearItem = {
      id: "G-" + Date.now(),
      name: gearName,
      category: gearCategory,
      status: gearStatus,
      assignedTo: gearAssignedTo || "Studio",
    };
    saveGearToStorage([newGear, ...gearList]);
    setGearName("");
    setGearAssignedTo("");
    showToastMsg("✅ Gear added to inventory!");
  };

  const handleAddLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName || !leadPhone) return;
    const newLead: LeadInquiry = {
      id: "LEAD-" + Date.now(),
      clientName: leadName,
      phone: leadPhone,
      eventType: leadEvent,
      eventDate: leadDate,
      budget: Number(leadBudget) || 25000,
      status: "New Inquiry",
      notes: leadNotes,
    };
    saveLeadsToStorage([newLead, ...leads]);
    setLeadName("");
    setLeadPhone("");
    setLeadBudget("");
    setLeadNotes("");
    showToastMsg("✅ Inquiry Lead Saved!");
  };

  const handleConvertLeadToQuote = (lead: LeadInquiry) => {
    handleResetForm();
    setDocType("ESTIMATE");
    setClientName(lead.clientName);
    setPhone(lead.phone);
    setEventType(lead.eventType);
    setEventDate(lead.eventDate);
    setItems([{ desc: lead.eventType, qty: 1, rate: lead.budget || 25000 }]);
    setNotes(lead.notes);
    const updatedLeads = leads.map((l) =>
      l.id === lead.id ? { ...l, status: "Converted" as const } : l
    );
    saveLeadsToStorage(updatedLeads);
    setActiveTab("billing");
    showToastMsg("📝 Lead loaded into Quotation Builder!");
  };

  // UPI QR URL for Live Invoice Preview
  const { qrImageUrl: qrCodeImg } = getUpiAndQrForAmount(
    currentTotals.balanceDue,
    editId || "INV"
  );

  // --- 1. LOCK SCREEN ---
  const handleImportLeads = (items: any[]): number => {
    let added = 0;
    setLeads((prev) => {
      const existingPhones = new Set(prev.map((l) => (l.phone || "").replace(/\D/g, "")));
      const next = [...prev];
      for (const item of items) {
        const cleanPhone = (item.whatsapp || item.mobile || "").replace(/\D/g, "");
        const leadId = `WEB-${item.id}`;
        if (next.some((l) => l.id === leadId) || (cleanPhone && existingPhones.has(cleanPhone))) {
          continue;
        }
        const parsedBudget = Number(String(item.budget || "").replace(/[^0-9.]/g, "")) || 0;
        next.unshift({
          id: leadId,
          clientName: item.name || "Website Client",
          phone: item.whatsapp || item.mobile || "",
          eventType: item.event_type || "Wedding",
          eventDate: item.event_date || new Date().toISOString().slice(0, 10),
          budget: parsedBudget,
          status: "New Inquiry",
          notes: [item.location, item.message].filter(Boolean).join(" • "),
        });
        if (cleanPhone) existingPhones.add(cleanPhone);
        added++;
      }
      return next;
    });
    return added;
  };

  const handleImportEvents = (items: any[]): number => {
    let added = 0;
    setBookings((prev) => {
      const next = [...prev];
      for (const ev of items) {
        const evId = ev.event_code || `EVT-${String(ev.id).slice(0, 6).toUpperCase()}`;
        if (next.some((b) => b.id === evId || b.id === `EVT-${ev.id}`)) {
          continue;
        }
        const driveUrl = ev.drive_folder_id
          ? `https://drive.google.com/drive/folders/${ev.drive_folder_id}`
          : "";
        next.unshift({
          id: evId,
          docType: "ESTIMATE",
          clientName: ev.client_name || ev.event_name || "Studio Client",
          phone: ev.whatsapp || ev.phone || "",
          address: ev.location || "",
          eventType: ev.event_type || ev.event_name || "Wedding",
          eventDate: ev.event_date || new Date().toISOString().slice(0, 10),
          venue: ev.location || "",
          stage: "Booked",
          driveLink: driveUrl,
          items: [
            {
              desc: `${ev.event_name || "Photography Event"} (${ev.photo_count || 0} photos synced)`,
              qty: 1,
              rate: 0,
            },
          ],
          gstPercent: 0,
          discount: 0,
          advancePaid: 0,
          paymentMode: "UPI / GPay",
          paymentLogs: [],
          notes: ev.slug ? `Client Gallery: /gallery/${ev.slug}` : "",
        });
        added++;
      }
      return next;
    });
    return added;
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4 text-white">
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl max-w-md w-full shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-14 h-14 bg-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-3 text-2xl font-bold">
              📸
            </div>
            <h1 className="text-xl font-bold">{studioName}</h1>
            <p className="text-xs text-zinc-400 mt-1">Private Admin Billing & Studio ERP</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Secret Admin Password</label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Password daalein..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500"
                required
              />
            </div>
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full bg-amber-600 hover:bg-amber-500 text-white font-semibold py-3 rounded-xl text-sm transition"
            >
              🔓 Unlock Studio ERP
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- 2. MAIN STUDIO ERP ---
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row relative">
      {/* Floating Save Toast Notification */}
      {saveToast && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl font-bold text-xs animate-bounce">
          {saveToast}
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-zinc-900 border-b md:border-b-0 md:border-r border-zinc-800 p-5 flex flex-col justify-between print:hidden">
        <div>
          <div className="flex items-center gap-3 pb-5 border-b border-zinc-800">
            <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center font-bold text-lg">
              📸
            </div>
            <div>
              <h1 className="font-bold text-sm text-white leading-tight">{studioName}</h1>
              <p className="text-[11px] text-amber-400">Ultimate Studio ERP</p>
            </div>
          </div>

          <nav className="mt-5 flex md:flex-col gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                activeTab === "dashboard"
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              📊 Dashboard & Reports
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("whatsapp")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition flex items-center justify-between ${
                activeTab === "whatsapp"
                  ? "bg-emerald-600 text-white"
                  : "text-emerald-400 bg-emerald-950/30 hover:bg-zinc-800"
              }`}
            >
              <span>🤖 WhatsApp & QR Auto</span>
              <span className="bg-emerald-500 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {pendingClientsList.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("pipeline")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                activeTab === "pipeline"
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              🎬 Shoots & HDD Backup
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("calendar")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                activeTab === "calendar"
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              📅 Shoot Calendar & Crew
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("billing")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                activeTab === "billing"
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              🧾 Invoice & Quote Builder
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("leads")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                activeTab === "leads"
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              📞 Inquiry & Leads ({leads.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("expenses")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                activeTab === "expenses"
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              💸 Expenses & Lab Khata
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("gear")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                activeTab === "gear"
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              🎥 Camera & Gear Inventory
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                activeTab === "settings"
                  ? "bg-amber-600 text-white"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              ⚙️ Settings & Cloud Backup
            </button>
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-zinc-800 space-y-2 hidden md:block">
          <button
            type="button"
            onClick={handleExportCSV}
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 py-2 rounded-lg text-xs font-semibold transition"
          >
            📥 Export Excel (CSV)
          </button>
          <button
            type="button"
            onClick={handleDownloadFullBackup}
            className="w-full bg-sky-600/20 hover:bg-sky-600 text-sky-400 hover:text-white py-2 rounded-lg text-xs font-semibold transition"
          >
            ☁️ Download Full Backup
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white py-2 rounded-lg text-xs font-semibold transition"
          >
            🔒 Lock Admin ERP
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {/* TAB: WHATSAPP & QR AUTOMATION HUB */}
        {activeTab === "whatsapp" && (
          <div className="space-y-6">
            <div className="bg-emerald-950/30 border border-emerald-800/60 p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="bg-emerald-500 text-black text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase">
                  Smart Vasooli Bot Active
                </span>
                <h2 className="text-xl font-bold mt-2">
                  🤖 WhatsApp Pending Payment & QR Automation
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Jin clients ka balance baki hai, unko 1-Click ya Stage-Change par{" "}
                  <strong className="text-emerald-400">Scannable UPI QR Code ({upiId})</strong> aur Payment Reminder bhejein.
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-400">Total Pending Vasooli</p>
                <p className="text-2xl font-extrabold text-amber-400">
                  ₹{totalPending.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-emerald-400">
                  {pendingClientsList.length} Clients Pending
                </p>
              </div>
            </div>

            {/* Automation Rules Switches */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-white">
                    ⚡ Auto-Trigger on New Bill Save
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Jab bhi kisi bill mein Balance Due bache, save karte hi WhatsApp QR bhejne ka popup aaye
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoTriggerOnSave}
                  onChange={(e) => setAutoTriggerOnSave(e.target.checked)}
                  className="w-5 h-5 accent-emerald-500"
                />
              </label>

              <label className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-white">
                    🎬 Auto-Trigger When Work is &quot;Ready&quot; / &quot;Selection Pending&quot;
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Pipeline mein stage badalte hi client ko &quot;Work Ready + Pay Pending QR&quot; message chala jaye
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoTriggerOnStageChange}
                  onChange={(e) => setAutoTriggerOnStageChange(e.target.checked)}
                  className="w-5 h-5 accent-emerald-500"
                />
              </label>
            </div>

            {/* Pending Clients Queue with Live QR Preview */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-zinc-300">
                📋 Pending Payment Queue ({pendingClientsList.length} Clients)
              </h3>

              {pendingClientsList.length === 0 ? (
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl text-center text-zinc-400 text-sm">
                  🎉 Badhai ho! Kisi bhi client ka koi paisa pending nahi hai.
                </div>
              ) : (
                pendingClientsList.map((b) => {
                  const t = calcBookingTotals(b);
                  const { qrImageUrl } = getUpiAndQrForAmount(t.balanceDue, b.id);

                  return (
                    <div
                      key={b.id}
                      className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={qrImageUrl}
                          alt="Client QR"
                          className="w-16 h-16 rounded-lg bg-white p-1 border border-zinc-700"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-amber-400 font-bold">
                              {b.id}
                            </span>
                            <span className="bg-zinc-800 text-[10px] px-2 py-0.5 rounded-full">
                              {b.stage}
                            </span>
                            {b.lastReminderDate && (
                              <span className="text-[10px] text-emerald-400">
                                ✓ Last Sent: {b.lastReminderDate}
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-base mt-0.5">{b.clientName}</h4>
                          <p className="text-xs text-zinc-400">
                            📞 {b.phone} • {b.eventType} • 📅 {b.eventDate}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="text-right mr-2">
                          <p className="text-[11px] text-zinc-400">
                            Total: ₹{t.grandTotal.toLocaleString("en-IN")} | Paid: ₹
                            {b.advancePaid.toLocaleString("en-IN")}
                          </p>
                          <p className="text-base font-extrabold text-amber-400">
                            Pending: ₹{t.balanceDue.toLocaleString("en-IN")}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => sendAutomatedPaymentReminder(b, "GENTLE")}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition"
                        >
                          📲 Send Reminder + QR
                        </button>

                        <button
                          type="button"
                          onClick={() => sendAutomatedPaymentReminder(b, "READY_DELIVERY")}
                          className="bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white px-3 py-2 rounded-xl text-xs font-semibold transition"
                        >
                          🎉 &quot;Album Ready&quot; + QR
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLoadBooking(b)}
                          className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-2 rounded-xl text-xs font-semibold"
                        >
                          Edit Bill
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <BillingSupabaseSync
                  onImportLeads={handleImportLeads}
                  onImportEvents={handleImportEvents}
                />
                <h2 className="text-2xl font-bold">Studio Financial Overview</h2>
                <p className="text-xs text-zinc-400">
                  Total Billed, Market Vasooli, Quotations aur Asli Munafa
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("whatsapp")}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold"
                >
                  🤖 Pending Vasooli ({pendingClientsList.length})
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold"
                >
                  📥 Download Excel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleResetForm();
                    setActiveTab("billing");
                  }}
                  className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold"
                >
                  + Naya Bill / Estimate
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                <p className="text-xs text-zinc-400">Total Billed ({invoiceList.length} Invoices)</p>
                <h3 className="text-2xl font-bold mt-1">
                  ₹{totalRevenue.toLocaleString("en-IN")}
                </h3>
                <p className="text-[11px] text-emerald-400 mt-1">
                  Cash/UPI Received: ₹{totalCollected.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                <p className="text-xs text-zinc-400">Market Pending (Vasooli)</p>
                <h3 className="text-2xl font-bold text-amber-400 mt-1">
                  ₹{totalPending.toLocaleString("en-IN")}
                </h3>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Open Quotations: {estimateList.length}
                </p>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                <p className="text-xs text-zinc-400">Studio Kharcha (Expenses)</p>
                <h3 className="text-2xl font-bold text-rose-400 mt-1">
                  ₹{totalExp.toLocaleString("en-IN")}
                </h3>
                <p className="text-[11px] text-zinc-500 mt-1">Album Lab & Freelancers</p>
              </div>

              <div className="bg-zinc-900 border border-emerald-900/50 p-5 rounded-2xl">
                <p className="text-xs text-emerald-400 font-semibold">Net Cash Profit (Bachat)</p>
                <h3 className="text-2xl font-bold text-emerald-400 mt-1">
                  ₹{netProfit.toLocaleString("en-IN")}
                </h3>
                <p className="text-[11px] text-zinc-500 mt-1">Collected minus Expenses</p>
              </div>
            </div>

            {/* All Bookings & Quotations Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-bold text-sm">All Invoices & Quotations ({bookings.length})</h3>
                <input
                  type="text"
                  placeholder="Search client, phone ya HDD..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-zinc-400 border-b border-zinc-800">
                    <tr>
                      <th className="pb-3">ID / Type</th>
                      <th className="pb-3">Client</th>
                      <th className="pb-3">Event & Date</th>
                      <th className="pb-3">Stage & HDD</th>
                      <th className="pb-3">Total</th>
                      <th className="pb-3">Paid</th>
                      <th className="pb-3">Balance Due</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {bookings
                      .filter(
                        (b) =>
                          b.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          b.phone.includes(searchQuery) ||
                          b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (b.hddLabel && b.hddLabel.toLowerCase().includes(searchQuery.toLowerCase()))
                      )
                      .map((b) => {
                        const t = calcBookingTotals(b);
                        const isClash = dateCounts[b.eventDate] > 1;
                        return (
                          <tr key={b.id} className="hover:bg-zinc-800/40">
                            <td className="py-3 font-mono">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  b.docType === "ESTIMATE"
                                    ? "bg-purple-500/20 text-purple-300"
                                    : "bg-amber-500/20 text-amber-400"
                                }`}
                              >
                                {b.id}
                              </span>
                            </td>
                            <td className="py-3 font-semibold">
                              {b.clientName}
                              <div className="text-[11px] text-zinc-500">📞 {b.phone}</div>
                            </td>
                            <td className="py-3">
                              {b.eventType}
                              <div className="text-[11px] text-zinc-500 flex items-center gap-1">
                                <span>📅 {b.eventDate}</span>
                                {isClash && (
                                  <span className="bg-rose-500/20 text-rose-400 px-1.5 rounded text-[9px] font-bold">
                                    ⚠️ Same Date Clash
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3">
                              <span className="bg-zinc-800 px-2.5 py-1 rounded-full text-[11px]">
                                {b.stage}
                              </span>
                              {b.hddLabel && (
                                <div className="text-[10px] text-sky-400 mt-1">
                                  💾 {b.hddLabel}
                                </div>
                              )}
                            </td>
                            <td className="py-3 font-semibold">
                              ₹{t.grandTotal.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 text-emerald-400">
                              ₹{b.advancePaid.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 font-bold text-amber-400">
                              ₹{t.balanceDue.toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 text-right space-x-1.5">
                              {b.docType === "ESTIMATE" && (
                                <button
                                  type="button"
                                  onClick={() => handleConvertEstimateToInvoice(b)}
                                  className="bg-purple-600/20 text-purple-300 px-2 py-1 rounded-lg hover:bg-purple-600 hover:text-white transition"
                                >
                                  Convert to Bill
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleWhatsAppShare(b)}
                                className="bg-emerald-600/20 text-emerald-400 px-2.5 py-1 rounded-lg hover:bg-emerald-600 hover:text-white transition font-semibold"
                              >
                                {t.balanceDue > 0 ? "📲 Send QR Reminder" : "WhatsApp"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleLoadBooking(b)}
                                className="bg-zinc-800 text-zinc-200 px-2.5 py-1 rounded-lg hover:bg-zinc-700"
                              >
                                Edit / Print
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBooking(b.id)}
                                className="text-rose-400 hover:text-rose-300 px-1.5"
                              >
                                🗑️
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SHOOTS, HDD BACKUP & DELIVERY PIPELINE */}
        {activeTab === "pipeline" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Shoots, Hard Disk Backup & Delivery Pipeline</h2>
                <p className="text-xs text-zinc-400">
                  Har shoot ka live status, Hard Disk number, Album Sheets aur Complimentary Gifts track karein
                </p>
              </div>
              <div className="flex gap-2">
                <select
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="ALL">All Stages ({bookings.length})</option>
                  <option value="Booked">📅 Booked</option>
                  <option value="Shoot Done">🎥 Shoot Done</option>
                  <option value="Selection Pending">👀 Selection Pending</option>
                  <option value="In Editing">💻 In Editing</option>
                  <option value="Album Lab">🖨️ Album Lab</option>
                  <option value="Ready">✅ Ready</option>
                  <option value="Delivered">🎉 Delivered</option>
                </select>
                <input
                  type="text"
                  placeholder="Search client ya HDD..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {bookings
                .filter((b) => stageFilter === "ALL" || b.stage === stageFilter)
                .filter(
                  (b) =>
                    b.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    b.phone.includes(searchQuery) ||
                    (b.hddLabel && b.hddLabel.toLowerCase().includes(searchQuery.toLowerCase()))
                )
                .map((b) => {
                  const t = calcBookingTotals(b);
                  return (
                    <div
                      key={b.id}
                      className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono text-amber-400 font-bold">
                            {b.id}
                          </span>
                          <span className="text-xs text-zinc-400">• 📅 {b.eventDate}</span>
                          {b.venue && (
                            <span className="text-xs text-zinc-400">• 📍 {b.venue}</span>
                          )}
                          {b.hddLabel && (
                            <span className="bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded text-[10px] font-semibold">
                              💾 {b.hddLabel} {b.dataSizeGb ? `(${b.dataSizeGb})` : ""}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-base">{b.clientName}</h3>
                        <p className="text-xs text-zinc-400">
                          {b.eventType} • 📞 {b.phone}
                        </p>
                        {b.folderPath && (
                          <p className="text-[11px] text-zinc-500 font-mono">
                            📁 Folder: {b.folderPath}
                          </p>
                        )}
                        {b.giftsChecklist && b.giftsChecklist.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {b.giftsChecklist.map((g, i) => (
                              <span
                                key={i}
                                className="bg-emerald-950/60 border border-emerald-800/50 text-emerald-300 text-[10px] px-2 py-0.5 rounded"
                              >
                                🎁 {g}
                              </span>
                            ))}
                          </div>
                        )}
                        {b.driveLink && (
                          <a
                            href={b.driveLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block text-xs text-sky-400 hover:underline pt-1"
                          >
                            📂 Open Client Google Drive Folder ↗
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div>
                          <label className="text-[10px] text-zinc-400 block mb-1">
                            Work Stage (Auto-WhatsApp Trigger)
                          </label>
                          <select
                            value={b.stage}
                            onChange={(e) =>
                              handleStageUpdateWithAutomation(
                                b,
                                e.target.value as PipelineStage
                              )
                            }
                            className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-amber-400 font-semibold"
                          >
                            <option value="Booked">📅 Booked</option>
                            <option value="Shoot Done">🎥 Shoot Done</option>
                            <option value="Selection Pending">👀 Photo Selection Pending</option>
                            <option value="In Editing">💻 In Editing</option>
                            <option value="Album Lab">🖨️ Sent to Album Lab</option>
                            <option value="Ready">✅ Ready for Delivery</option>
                            <option value="Delivered">🎉 Delivered</option>
                          </select>
                        </div>

                        <div className="text-right">
                          <p className="text-xs text-zinc-400">Balance Due</p>
                          <p className="text-sm font-bold text-amber-400">
                            ₹{t.balanceDue.toLocaleString("en-IN")}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleWhatsAppShare(b)}
                          className="bg-emerald-600/20 text-emerald-400 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-emerald-600 hover:text-white"
                        >
                          {t.balanceDue > 0 ? "📲 Send QR Reminder" : "WhatsApp Status"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLoadBooking(b)}
                          className="bg-amber-600 hover:bg-amber-500 text-white px-3 py-2 rounded-xl text-xs font-semibold"
                        >
                          Bill Kholein
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* NEW TAB: SHOOT CALENDAR & CREW DUTY SHEET */}
        {activeTab === "calendar" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">📅 Multi-Event Shoot Calendar & Crew Duty</h2>
                <p className="text-xs text-zinc-400">
                  Date-wise bookings, Double-Booking clash alerts aur Cameraman WhatsApp Duty Sheet
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleResetForm();
                  setActiveTab("billing");
                }}
                className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-xl text-xs font-semibold"
              >
                + Add New Booking Schedule
              </button>
            </div>

            <div className="space-y-4">
              {[...bookings]
                .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
                .map((b) => {
                  const isClash = dateCounts[b.eventDate] > 1;
                  return (
                    <div
                      key={b.id}
                      className={`bg-zinc-900 border p-5 rounded-2xl space-y-3 ${
                        isClash ? "border-rose-600/70" : "border-zinc-800"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="bg-amber-500/20 text-amber-400 font-mono text-xs px-2 py-0.5 rounded font-bold">
                              📅 {b.eventDate}
                            </span>
                            {isClash && (
                              <span className="bg-rose-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                                ⚠️ DOUBLE BOOKING DATE CLASH ({dateCounts[b.eventDate]} Shoots on this day)
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold mt-1">
                            {b.clientName} — {b.eventType}
                          </h3>
                          <p className="text-xs text-zinc-400">
                            📍 Main Venue: {b.venue || "Not set"} • 📞 {b.phone}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleLoadBooking(b)}
                          className="bg-zinc-800 hover:bg-zinc-700 text-xs px-3 py-2 rounded-xl font-semibold"
                        >
                          ✏️ Manage Functions & Crew
                        </button>
                      </div>

                      {b.subEvents && b.subEvents.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-zinc-800">
                          {b.subEvents.map((ev, i) => (
                            <div
                              key={i}
                              className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-bold text-amber-400">
                                  {ev.name} ({ev.date} • {ev.time})
                                </p>
                                <p className="text-zinc-400">
                                  📍 {ev.venue} • 🎥 Crew: <strong>{ev.crewName}</strong>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleSendCrewWhatsAppDuty(b, ev)}
                                className="bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white px-2.5 py-1.5 rounded-lg text-[11px] font-semibold"
                              >
                                📲 Crew WhatsApp
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-zinc-500">
                          No sub-functions added yet (Click &quot;Manage Functions & Crew&quot; to add Haldi/Baraat/Drone crew).
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* TAB 3: BILLING & QUOTATION BUILDER */}
        {activeTab === "billing" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Form */}
            <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4 print:hidden">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">
                  {editId ? `Editing ${editId}` : "Naya Invoice / Quotation"}
                </h3>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="text-xs bg-zinc-800 px-2.5 py-1 rounded-lg text-zinc-300 hover:text-white"
                >
                  + New Blank Bill
                </button>
              </div>

              {/* 1-Click Package Presets */}
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1.5">
                  ⚡ 1-Click Ready Packages:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PACKAGES.map((pkg, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setItems(pkg.items)}
                      className="bg-zinc-950 border border-zinc-800 hover:border-amber-500 text-[11px] px-2.5 py-1 rounded-lg text-zinc-300 transition"
                    >
                      {pkg.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as "INVOICE" | "ESTIMATE")}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-semibold text-amber-400"
                  >
                    <option value="INVOICE">🧾 TAX INVOICE</option>
                    <option value="ESTIMATE">📝 QUOTATION / ESTIMATE</option>
                  </select>

                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Client ka Naam *"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    type="tel"
                    placeholder="WhatsApp Number *"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Event (e.g. Wedding Shoot)"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Venue / Village (e.g. Muhandra)"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as PipelineStage)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="Booked">Stage: Booked</option>
                    <option value="Shoot Done">Stage: Shoot Done</option>
                    <option value="Selection Pending">Stage: Selection Pending</option>
                    <option value="In Editing">Stage: In Editing</option>
                    <option value="Album Lab">Stage: Album Lab</option>
                    <option value="Ready">Stage: Ready</option>
                    <option value="Delivered">Stage: Delivered</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Google Drive Link (Optional)"
                    value={driveLink}
                    onChange={(e) => setDriveLink(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                {/* Items List */}
                <div className="space-y-2 pt-2 border-t border-zinc-800">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-zinc-400">
                      Package Services & Deliverables
                    </span>
                    <button
                      type="button"
                      onClick={() => setItems([...items, { desc: "", qty: 1, rate: 5000 }])}
                      className="text-xs text-amber-400 font-semibold"
                    >
                      + Add Line Item
                    </button>
                  </div>

                  {items.map((it, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-1.5">
                      <input
                        type="text"
                        placeholder="Description"
                        value={it.desc}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].desc = e.target.value;
                          setItems(copy);
                        }}
                        className="col-span-6 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        value={it.qty}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].qty = Number(e.target.value);
                          setItems(copy);
                        }}
                        className="col-span-2 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-center"
                      />
                      <input
                        type="number"
                        value={it.rate}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].rate = Number(e.target.value);
                          setItems(copy);
                        }}
                        className="col-span-3 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setItems(items.filter((_, i) => i !== idx))}
                        className="col-span-1 text-rose-400 font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>

                {/* Extra Album Sheet Calculator */}
                <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-400">
                      📖 Album Sheet & Extra Charge Calculator
                    </span>
                    {extraSheetsCount > 0 && (
                      <button
                        type="button"
                        onClick={handleAddExtraSheetsToBill}
                        className="bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white px-2 py-0.5 rounded text-[10px] font-bold"
                      >
                        + Add ₹{extraSheetsCost} to Bill
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] text-zinc-400">Pkg Sheets</label>
                      <input
                        type="number"
                        value={includedSheets}
                        onChange={(e) => setIncludedSheets(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400">Actual Printed</label>
                      <input
                        type="number"
                        value={actualSheets}
                        onChange={(e) => setActualSheets(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400">₹ / Extra Sheet</label>
                      <input
                        type="number"
                        value={extraSheetRate}
                        onChange={(e) => setExtraSheetRate(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                      />
                    </div>
                  </div>
                </div>

                {/* Hard Disk & Raw Data Backup Tracker */}
                <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl space-y-2">
                  <span className="text-[11px] font-semibold text-sky-400 block">
                    💾 Hard Disk & Raw Data Backup Location
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    <input
                      type="text"
                      placeholder="Disk (e.g. HDD #4)"
                      value={hddLabel}
                      onChange={(e) => setHddLabel(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                    />
                    <input
                      type="text"
                      placeholder="Folder Path"
                      value={folderPath}
                      onChange={(e) => setFolderPath(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                    />
                    <input
                      type="text"
                      placeholder="Size (e.g. 180 GB)"
                      value={dataSizeGb}
                      onChange={(e) => setDataSizeGb(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                    />
                  </div>
                </div>

                {/* Complimentary Gifts Checklist */}
                <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl space-y-2">
                  <span className="text-[11px] font-semibold text-emerald-400 block">
                    🎁 Complimentary Gifts Included (Prints on Bill):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {DEFAULT_GIFTS.map((gift) => {
                      const active = giftsChecklist.includes(gift);
                      return (
                        <button
                          key={gift}
                          type="button"
                          onClick={() => toggleGiftItem(gift)}
                          className={`text-[10px] px-2.5 py-1 rounded-lg border transition ${
                            active
                              ? "bg-emerald-600/30 border-emerald-500 text-emerald-200 font-bold"
                              : "bg-zinc-900 border-zinc-800 text-zinc-400"
                          }`}
                        >
                          {active ? "✓ " : "+ "} {gift}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Multi-Event Crew Schedule Adder */}
                <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl space-y-2">
                  <span className="text-[11px] font-semibold text-purple-400 block">
                    🎬 Sub-Functions & Crew Assignment (Haldi/Baraat/Drone)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    <input
                      type="text"
                      placeholder="Function (e.g. Haldi / Baraat)"
                      value={subEventName}
                      onChange={(e) => setSubEventName(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                    />
                    <input
                      type="text"
                      placeholder="Time (e.g. 7:00 PM)"
                      value={subEventTime}
                      onChange={(e) => setSubEventTime(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                    />
                    <input
                      type="text"
                      placeholder="Crew Name (e.g. Aman Candid)"
                      value={subEventCrew}
                      onChange={(e) => setSubEventCrew(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                    />
                    <input
                      type="tel"
                      placeholder="Crew WhatsApp No."
                      value={subEventCrewPhone}
                      onChange={(e) => setSubEventCrewPhone(e.target.value)}
                      className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSubEvent}
                    className="w-full bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white py-1 rounded-lg text-xs font-semibold"
                  >
                    + Add Function & Crew
                  </button>
                  {subEvents.length > 0 && (
                    <div className="space-y-1 pt-1 text-[11px]">
                      {subEvents.map((ev, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center bg-zinc-900 px-2 py-1 rounded"
                        >
                          <span>
                            {ev.name} ({ev.time}) — 🎥 {ev.crewName}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSubEvents(subEvents.filter((_, i) => i !== idx))
                            }
                            className="text-rose-400 font-bold"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Taxes, Discount & Advance */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-800">
                  <div>
                    <label className="text-[10px] text-zinc-400">GST %</label>
                    <input
                      type="number"
                      value={gstPercent}
                      onChange={(e) => setGstPercent(Number(e.target.value))}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400">Discount (₹)</label>
                    <input
                      type="number"
                      value={discount}
                      onChange={(e) => setDiscount(Number(e.target.value))}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-emerald-400 font-bold">
                      Total Paid (₹)
                    </label>
                    <input
                      type="number"
                      value={advancePaid}
                      onChange={(e) => setAdvancePaid(Number(e.target.value))}
                      className="w-full bg-zinc-950 border border-emerald-700 rounded-lg px-2 py-1.5 text-xs text-emerald-400 font-bold"
                    />
                  </div>
                </div>

                {/* Installment (Part-Payment) Adder */}
                <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl space-y-2">
                  <span className="text-[11px] font-semibold text-zinc-400 block">
                    ➕ Add Part-Payment / Installment Record
                  </span>
                  <div className="grid grid-cols-12 gap-1.5">
                    <input
                      type="number"
                      placeholder="₹ Amount"
                      value={newInstallmentAmt}
                      onChange={(e) => setNewInstallmentAmt(e.target.value)}
                      className="col-span-4 bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-xs"
                    />
                    <select
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                      className="col-span-4 bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-xs"
                    >
                      <option value="UPI / GPay">UPI / GPay</option>
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Note (e.g. Shoot day)"
                      value={newInstallmentNote}
                      onChange={(e) => setNewInstallmentNote(e.target.value)}
                      className="col-span-4 bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddInstallment}
                    className="w-full bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
                  >
                    + Add to Paid Amount
                  </button>

                  {paymentLogs.length > 0 && (
                    <div className="pt-2 space-y-1 border-t border-zinc-800/80 text-[11px]">
                      {paymentLogs.map((log, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between bg-zinc-900 px-2.5 py-1 rounded text-zinc-300"
                        >
                          <span>
                            {index + 1}. {log.date} ({log.mode} - {log.note})
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-400 font-bold">
                              ₹{Number(log.amount).toLocaleString("en-IN")}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveInstallment(index)}
                              className="text-rose-400 hover:text-rose-300 font-bold"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <input
                  type="text"
                  placeholder="Special Note (e.g. Deliver reel within 5 days)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                />

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveBooking}
                    className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-semibold py-2.5 rounded-xl text-xs cursor-pointer shadow-lg"
                  >
                    💾 Save Record & Auto-QR
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintCleanInvoice}
                    className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    🖨️ Print / Save PDF
                  </button>
                </div>
              </div>
            </div>

            {/* Right Live A4 Printable Invoice */}
            <div
              id="printable-invoice-area"
              className="lg:col-span-7 bg-white text-zinc-900 p-8 rounded-2xl shadow-2xl"
            >
              <div className="flex justify-between items-start border-b-2 border-zinc-900 pb-5">
                <div>
                  <span className="bg-amber-500 text-white text-[10px] font-bold px-2.5 py-1 rounded uppercase">
                    {docType === "ESTIMATE" ? "QUOTATION / ESTIMATE" : "TAX INVOICE"}
                  </span>
                  <div className="flex items-center gap-3 mt-2">
                    {studioLogo && (<img src={studioLogo} alt="Studio Logo" className="w-12 h-12 object-contain rounded-lg border border-zinc-200 p-0.5" />)}
                    <h1 className="text-2xl font-extrabold tracking-tight">
                    {studioName}
                  </h1></div>
                  <p className="text-xs text-zinc-600">{studioTagline}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    📍 {studioAddress} • 📞 {studioPhone}
                  </p>
                  {studioGstin && (
                    <p className="text-[11px] font-semibold text-zinc-700">
                      GSTIN: {studioGstin}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500">Document No.</p>
                  <p className="text-lg font-bold font-mono">{editId || "NEW-DRAFT"}</p>
                  <p className="text-xs text-zinc-600 mt-1">Event Date: {formatIndianDate(eventDate)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 my-5 bg-zinc-100 p-4 rounded-xl text-xs">
                <div>
                  <p className="text-zinc-500 font-semibold">CLIENT DETAILS:</p>
                  <p className="font-bold text-sm mt-0.5">{clientName || "Walk-in Client"}</p>
                  <p className="text-zinc-700">Phone: {phone || "-"}</p>
                  {venue && <p className="text-zinc-700">Venue: {venue}</p>}
                </div>
                <div className="text-right">
                  <p className="text-zinc-500 font-semibold">EVENT & STATUS:</p>
                  <p className="font-bold text-sm mt-0.5">{eventType}</p>
                  <p className="text-amber-700 font-semibold">Stage: {stage}</p>
                  <p className="text-zinc-600 text-[11px]">
                    Album: {actualSheets}/{includedSheets} Sheets
                  </p>
                </div>
              </div>

              <table className="w-full text-left text-xs mb-4">
                <thead>
                  <tr className="border-b-2 border-zinc-300 text-zinc-600">
                    <th className="py-2">#</th>
                    <th className="py-2">Service / Package Description</th>
                    <th className="py-2 text-center">Qty</th>
                    <th className="py-2 text-right">Rate</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {items.map((it, i) => (
                    <tr key={i}>
                      <td className="py-2.5">{i + 1}</td>
                      <td className="py-2.5 font-semibold">{it.desc}</td>
                      <td className="py-2.5 text-center">{it.qty}</td>
                      <td className="py-2.5 text-right">
                        ₹{Number(it.rate).toLocaleString("en-IN")}
                      </td>
                      <td className="py-2.5 text-right font-bold">
                        ₹{(it.qty * it.rate).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Complimentary Gifts & Sub-Events on Bill */}
              {giftsChecklist.length > 0 && (
                <div className="mb-3 bg-zinc-50 border border-zinc-200 px-3 py-2 rounded-lg text-[11px]">
                  <span className="font-bold text-zinc-700">🎁 Complimentary Deliverables: </span>
                  <span className="text-zinc-600">{giftsChecklist.join(" • ")}</span>
                </div>
              )}

              {notes && (
                <p className="text-xs italic text-zinc-600 mb-4">
                  <strong>Note:</strong> {notes}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start border-t-2 border-zinc-900 pt-5">
                <div className="flex items-center gap-3 bg-zinc-100 p-3 rounded-xl">
                  <img
                    src={qrCodeImg}
                    alt="UPI QR"
                    className="w-20 h-20 rounded border bg-white p-1 shrink-0"
                  />
                  <div className="text-[11px]">
                    <p className="font-bold text-zinc-900">
                      Scan to Pay ₹{currentTotals.balanceDue.toLocaleString("en-IN")} via UPI
                    </p>
                    <p className="text-zinc-700 font-semibold">{upiId || "Configure UPI in Settings"}</p>
                    {bankName && (<p className="text-[10px] text-zinc-600 mt-0.5">Bank: {bankName}{accountNumber ? " | A/C: " + accountNumber : ""}{ifscCode ? " | IFSC: " + ifscCode : ""}</p>)}
                    <p className="text-zinc-500 mt-1 whitespace-pre-line text-[10px]">
                      {termsText}
                    </p>
                  </div>
                </div>

                {/* Totals + Vertical Installment Breakdown Directly Under Grand Total */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Subtotal:</span>
                    <span className="font-semibold">
                      ₹{currentTotals.subTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-600">GST ({gstPercent}%):</span>
                    <span>₹{currentTotals.gstAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Discount:</span>
                    <span className="text-rose-600">
                      - ₹{Number(discount).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold border-t border-zinc-300 pt-1.5">
                    <span>Grand Total:</span>
                    <span>₹{currentTotals.grandTotal.toLocaleString("en-IN")}</span>
                  </div>

                  {/* VERTICAL PART-PAYMENTS LIST DIRECTLY BELOW GRAND TOTAL */}
                  {paymentLogs.length > 0 && (
                    <div className="my-2 pl-2.5 border-l-2 border-emerald-500 bg-emerald-50/70 py-1.5 pr-2 rounded-r-lg space-y-1">
                      <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                        Part-Payments Received:
                      </p>
                      {paymentLogs.map((log, index) => (
                        <div
                          key={index}
                          className="flex justify-between items-center text-[11px] text-emerald-900 border-b border-emerald-200/60 last:border-none pb-0.5 last:pb-0"
                        >
                          <span>
                            {index + 1}. {log.date} ({log.mode}
                            {log.note ? ` - ${log.note}` : ""})
                          </span>
                          <span className="font-bold">
                            - ₹{Number(log.amount).toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-between text-emerald-700 font-bold pt-0.5">
                    <span>Total Paid:</span>
                    <span>₹{Number(advancePaid).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between bg-amber-100 text-amber-900 p-2 rounded-lg font-extrabold text-sm">
                    <span>BALANCE DUE:</span>
                    <span>₹{currentTotals.balanceDue.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* NEW TAB: INQUIRY & LEADS FOLLOW-UP CRM */}
        {activeTab === "leads" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl h-fit">
              <h3 className="font-bold text-base mb-4">📞 Add Walk-in / Call Inquiry</h3>
              <form onSubmit={handleAddLead} className="space-y-3 text-xs">
                <input
                  type="text"
                  placeholder="Client Name *"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                  required
                />
                <input
                  type="tel"
                  placeholder="WhatsApp Phone *"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                  required
                />
                <input
                  type="text"
                  placeholder="Event Interested (e.g. Wedding + Drone)"
                  value={leadEvent}
                  onChange={(e) => setLeadEvent(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={leadDate}
                    onChange={(e) => setLeadDate(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                  />
                  <input
                    type="number"
                    placeholder="Approx Budget (₹)"
                    value={leadBudget}
                    onChange={(e) => setLeadBudget(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Follow-up Note (e.g. Call on Sunday)"
                  value={leadNotes}
                  onChange={(e) => setLeadNotes(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                />
                <button
                  type="submit"
                  className="w-full bg-amber-600 hover:bg-amber-500 text-white font-semibold py-2.5 rounded-xl"
                >
                  + Save Inquiry Lead
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
              <h3 className="font-bold text-base mb-4">Inquiry Follow-up List ({leads.length})</h3>
              <div className="space-y-3 text-xs">
                {leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-bold">
                        {lead.status} • 📅 {lead.eventDate}
                      </span>
                      <h4 className="font-bold text-sm mt-1">{lead.clientName}</h4>
                      <p className="text-zinc-400">
                        📞 {lead.phone} • {lead.eventType} • Est. ₹
                        {lead.budget.toLocaleString("en-IN")}
                      </p>
                      {lead.notes && <p className="text-zinc-500 mt-0.5">📝 {lead.notes}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const clean = lead.phone.replace(/\D/g, "");
                          const num = clean.length === 10 ? "91" + clean : clean;
                          const msg = `Namaste *${lead.clientName}* ji 🙏,\n*${studioName}* mein sampark karne ke liye dhanyawad! Aapke *${lead.eventType}* (${lead.eventDate}) ke liye hamare paas best packages uplabdh hain. Bataiye kab baat kar sakte hain? 📸`;
                          window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, "_blank");
                        }}
                        className="bg-emerald-600/20 text-emerald-400 px-3 py-1.5 rounded-lg font-semibold"
                      >
                        📲 Follow-up WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConvertLeadToQuote(lead)}
                        className="bg-amber-600 text-white px-3 py-1.5 rounded-lg font-semibold"
                      >
                        🧾 Make Quotation
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          saveLeadsToStorage(leads.filter((item) => item.id !== lead.id))
                        }
                        className="text-rose-400 px-2"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STUDIO EXPENSES & FREELANCER/LAB KHATA */}
        {activeTab === "expenses" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl h-fit">
              <h3 className="font-bold text-base mb-4">Add Expense / Freelancer Khata</h3>
              <form onSubmit={handleAddExpense} className="space-y-3 text-xs">
                <input
                  type="text"
                  placeholder="Work / Expense Title (e.g. Priya Album Print)"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                  required
                />
                <input
                  type="text"
                  placeholder="Person / Lab Name (e.g. Color Lab Sagar / Aman Drone)"
                  value={expPaidTo}
                  onChange={(e) => setExpPaidTo(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                />
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                >
                  <option value="Album Printing Lab">Album Printing Lab</option>
                  <option value="Freelancer Payout">Drone / Candid Freelancer Payout</option>
                  <option value="Video Editor Payout">Video Editor Payout</option>
                  <option value="Camera & Gear Repair">Camera & Gear Maintenance</option>
                  <option value="Studio Rent & Bill">Studio Rent & Electricity</option>
                </select>
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Total Agreed (₹)"
                    value={expTotalAgreed}
                    onChange={(e) => setExpTotalAgreed(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                  />
                  <input
                    type="number"
                    placeholder="Amount Paid Now (₹) *"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-rose-600 hover:bg-rose-500 text-white font-semibold py-2.5 rounded-xl"
                >
                  + Record Expense / Payout
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
              <h3 className="font-bold text-base mb-4">Expense & Freelancer/Lab Khata History</h3>
              <div className="space-y-2 text-xs">
                {expenses.map((ex) => {
                  const pendingToPay = Math.max(
                    0,
                    (Number(ex.totalAgreed) || Number(ex.amount)) - Number(ex.amount)
                  );
                  return (
                    <div
                      key={ex.id}
                      className="flex flex-wrap items-center justify-between bg-zinc-950 p-3.5 rounded-xl border border-zinc-800 gap-2"
                    >
                      <div>
                        <p className="font-bold text-sm">{ex.title}</p>
                        <p className="text-zinc-400">
                          {ex.category} {ex.paidTo ? `• 👤 ${ex.paidTo}` : ""} • 📅 {ex.date}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="font-bold text-rose-400 text-sm block">
                            Paid: ₹{ex.amount.toLocaleString("en-IN")}
                          </span>
                          {pendingToPay > 0 && (
                            <span className="text-[11px] text-amber-400 font-semibold">
                              Baki Dena Hai: ₹{pendingToPay.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            saveExpensesToStorage(expenses.filter((i) => i.id !== ex.id))
                          }
                          className="text-zinc-500 hover:text-rose-400"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: CAMERA & GEAR INVENTORY */}
        {activeTab === "gear" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl h-fit">
              <h3 className="font-bold text-base mb-4">Add Studio Camera / Gear</h3>
              <form onSubmit={handleAddGear} className="space-y-3 text-xs">
                <input
                  type="text"
                  placeholder="Gear Name (e.g. Sony A7M4 / DJI Ronin)"
                  value={gearName}
                  onChange={(e) => setGearName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                  required
                />
                <select
                  value={gearCategory}
                  onChange={(e) => setGearCategory(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                >
                  <option value="Camera Body">Camera Body</option>
                  <option value="Lens">Prime / Zoom Lens</option>
                  <option value="Drone">Drone</option>
                  <option value="Gimbal & Audio">Gimbal & Mic</option>
                  <option value="Lighting">Flash & Video Lights</option>
                </select>
                <input
                  type="text"
                  placeholder="Kiske paas hai? (e.g. Suraj / Studio Locker)"
                  value={gearAssignedTo}
                  onChange={(e) => setGearAssignedTo(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5"
                />
                <button
                  type="submit"
                  className="w-full bg-amber-600 hover:bg-amber-500 text-white font-semibold py-2.5 rounded-xl"
                >
                  + Add Gear to Inventory
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
              <h3 className="font-bold text-base mb-4">Studio Equipment Tracker</h3>
              <div className="space-y-2 text-xs">
                {gearList.map((g) => (
                  <div
                    key={g.id}
                    className="flex flex-wrap items-center justify-between bg-zinc-950 p-3.5 rounded-xl border border-zinc-800 gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm">{g.name}</p>
                      <p className="text-zinc-400">
                        {g.category} • Holder: {g.assignedTo}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={g.status}
                        onChange={(e) => {
                          const updated = gearList.map((item) =>
                            item.id === g.id
                              ? { ...item, status: e.target.value as GearItem["status"] }
                              : item
                          );
                          saveGearToStorage(updated);
                        }}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-semibold text-amber-400"
                      >
                        <option value="In Studio">🏠 In Studio</option>
                        <option value="On Shoot">🎥 Out on Shoot</option>
                        <option value="In Repair">🔧 In Repair</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          saveGearToStorage(gearList.filter((i) => i.id !== g.id))
                        }
                        className="text-zinc-500 hover:text-rose-400"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: STUDIO SETTINGS & CLOUD JSON BACKUP */}
        {activeTab === "settings" && (
          <div className="max-w-xl bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4 text-xs">
            <h3 className="font-bold text-base">Studio Bill Header, UPI & Backup Settings</h3>
            <div>
              <label className="text-zinc-400 block mb-1">Studio Name</label>
              <input
                type="text"
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="text-zinc-400 block mb-1">Tagline / Services</label>
              <input
                type="text"
                value={studioTagline}
                onChange={(e) => setStudioTagline(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-zinc-400 block mb-1">Studio Phone</label>
                <input
                  type="text"
                  value={studioPhone}
                  onChange={(e) => setStudioPhone(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-amber-400 font-bold block mb-1">
                  Asli UPI ID (PhonePe / GPay / Paytm)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 9752375522@ybl"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full bg-zinc-950 border border-amber-500 rounded-xl px-3 py-2 text-amber-400 font-bold"
                />
              </div>
            </div>

            {/* QR Mode Selector */}
            <label className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-xl flex items-center justify-between cursor-pointer">
              <div>
                <p className="font-bold text-white">
                  Lock Exact Amount in QR (Only for Business/Merchant UPI)
                </p>
                <p className="text-[11px] text-zinc-400">
                  Agar aapka Normal Savings Account UPI hai toh isko OFF rakhein taaki ₹2,000+ ke bill par PhonePe technical issue na de.
                </p>
              </div>
              <input
                type="checkbox"
                checked={includeAmountInQr}
                onChange={(e) => setIncludeAmountInQr(e.target.checked)}
                className="w-5 h-5 accent-amber-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-zinc-400 block mb-1">Studio Address</label>
                <input
                  type="text"
                  value={studioAddress}
                  onChange={(e) => setStudioAddress(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">GSTIN (Optional)</label>
                <input
                  type="text"
                  value={studioGstin}
                  onChange={(e) => setStudioGstin(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="text-zinc-400 block mb-1">Bill Terms & Conditions</label>
              <textarea
                rows={3}
                value={termsText}
                onChange={(e) => setTermsText(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2"
              />
            </div>

            {/* Full Backup & Restore (PC <-> Phone Sync) */}
            <div className="p-4 bg-sky-950/30 border border-sky-800/60 rounded-xl space-y-3">
              <h4 className="font-bold text-sky-400 text-sm">
                ☁️ 1-Click Full Studio Backup & Restore (PC ➔ Mobile Transfer)
              </h4>
              <p className="text-[11px] text-zinc-400">
                Apne computer se poora data download karein aur phone mein Restore karke dono jagah same data chalayein:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadFullBackup}
                  className="bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-xl font-semibold"
                >
                  📥 Download Full Backup (.json)
                </button>
                <label className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-4 py-2 rounded-xl font-semibold cursor-pointer">
                  📤 Restore Backup File
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleRestoreFullBackup}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Optional Background WhatsApp API Box */}
            <div className="p-4 bg-emerald-950/30 border border-emerald-800/60 rounded-xl space-y-3">
              <h4 className="font-bold text-emerald-400 text-sm">
                🤖 Optional: Background WhatsApp API (UltraMsg / WATI / Webhook)
              </h4>
              <input
                type="text"
                placeholder="https://api.ultramsg.com/instanceXXXX/messages/chat (Optional)"
                value={waApiWebhookUrl}
                onChange={(e) => setWaApiWebhookUrl(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2"
              />
              <input
                type="text"
                placeholder="API Secret Token (Optional)"
                value={waApiToken}
                onChange={(e) => setWaApiToken(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2"
              />
            </div>

            <button
              type="button"
              onClick={saveSettingsToStorage}
              className="bg-amber-600 hover:bg-amber-500 text-white font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
            >
              💾 Save Studio Settings
            </button>
          </div>
        )}
      </main>
    </div>
  );
}