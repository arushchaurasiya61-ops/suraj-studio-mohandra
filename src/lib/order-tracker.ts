export type OrderStageId =
  | "booked"
  | "shoot_done"
  | "gallery_ready"
  | "selection_done"
  | "designing"
  | "printing"
  | "ready"
  | "delivered";

export type OrderPaymentStatus = "pending" | "partial" | "paid";

export interface OrderStageDef {
  id: OrderStageId;
  label: string;
  hindiLabel: string;
  description: string;
}

export const ORDER_STAGES: OrderStageDef[] = [
  {
    id: "booked",
    label: "Booking Confirmed",
    hindiLabel: "Date Book Ho Gayi",
    description: "Your event date is reserved with our studio.",
  },
  {
    id: "shoot_done",
    label: "Shoot Completed",
    hindiLabel: "Shoot Complete",
    description: "Event coverage is finished and data backup is safe.",
  },
  {
    id: "gallery_ready",
    label: "Gallery Uploaded",
    hindiLabel: "Gallery Ready Hai",
    description: "Photos are uploaded online for viewing & album selection.",
  },
  {
    id: "selection_done",
    label: "Selection Received",
    hindiLabel: "Selection Mil Gayi",
    description: "Your chosen album photos & notes are with our team.",
  },
  {
    id: "designing",
    label: "Album Designing",
    hindiLabel: "Design Chal Rahi Hai",
    description: "Karizma album sheets & color grading are in progress.",
  },
  {
    id: "printing",
    label: "Printing & Binding",
    hindiLabel: "Printing Lab Mein Hai",
    description: "Approved sheets are sent to the lab for printing & binding.",
  },
  {
    id: "ready",
    label: "Ready for Delivery",
    hindiLabel: "Lene Ke Liye Ready",
    description: "Your album/files are ready for pickup or delivery at studio.",
  },
  {
    id: "delivered",
    label: "Delivered",
    hindiLabel: "Deliver Ho Gaya",
    description: "Order completed and handed over. Thank you for choosing us!",
  },
];

export interface OrderTrackerRecord {
  eventId: string;
  stage: OrderStageId;
  expectedDeliveryDate: string;
  deliveryType: string;
  clientNote: string;
  paymentStatus: OrderPaymentStatus;
  balanceNote: string;
  flipbookSlug: string;
  stageDates: Partial<Record<OrderStageId, string>>;
  updatedAt: string;
}

export interface PublicTrackedOrder {
  eventId: string;
  eventCode: string;
  eventName: string;
  clientName: string;
  eventDate: string;
  location: string;
  photoCount: number;
  selectionCount: number;
  gallerySlug: string;
  passwordProtected: boolean;
  flipbookSlug: string;
  stage: OrderStageId;
  expectedDeliveryDate: string;
  deliveryType: string;
  clientNote: string;
  paymentStatus: OrderPaymentStatus;
  balanceNote: string;
  stageDates: Partial<Record<OrderStageId, string>>;
  updatedAt: string;
}

export function getStageIndex(stage: OrderStageId): number {
  const idx = ORDER_STAGES.findIndex((s) => s.id === stage);
  return idx >= 0 ? idx : 0;
}

export function getStageDef(stage: OrderStageId): OrderStageDef {
  return ORDER_STAGES[getStageIndex(stage)] || ORDER_STAGES[0];
}

export function inferInitialStage(params: {
  eventDate?: string | null;
  photoCount?: number | null;
  hasSelection?: boolean;
}): OrderStageId {
  if (params.hasSelection) return "selection_done";
  if ((params.photoCount || 0) > 0) return "gallery_ready";
  if (params.eventDate) {
    const dt = new Date(params.eventDate);
    if (!Number.isNaN(dt.getTime()) && dt.getTime() < Date.now() - 86400000) {
      return "shoot_done";
    }
  }
  return "booked";
}

export function formatIndianShortDate(iso?: string | null): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return iso;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const mo = months[Number(m[2]) - 1] || m[2];
  return `${m[3]} ${mo} ${m[1]}`;
}

export function last10Digits(phone?: string | null): string {
  const digits = (phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
}

export function normalizeWaPhone(phone?: string | null): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "919752579532";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function isValidStageId(value: unknown): value is OrderStageId {
  return (
    typeof value === "string" &&
    ORDER_STAGES.some((s) => s.id === value)
  );
}