export type PrintOrderStatus =
  | "new"
  | "editing"
  | "printing"
  | "ready"
  | "delivered"
  | "cancelled";

export type PrintPaymentStatus = "unpaid" | "advance" | "paid";

export interface PrintCatalogItem {
  id: string;
  name: string;
  size: string;
  category: "Frame" | "Print" | "Passport" | "Restoration" | "Gift";
  price: number;
  unitLabel: string;
  description: string;
  hasFrameFinish: boolean;
  popular?: boolean;
  imageUrl?: string;
}

export interface PrintOrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  phone: string;
  productId: string;
  productName: string;
  productSize: string;
  frameFinish: string;
  quantity: number;
  unitPrice: number;
  retouchingAdded: boolean;
  retouchingFee: number;
  deliveryMode: "pickup" | "delivery";
  deliveryAddress: string;
  totalAmount: number;
  notes: string;
  photoUrls: string[];
  status: PrintOrderStatus;
  paymentStatus: PrintPaymentStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export const PRINT_CATALOG_KEY = "print_catalog_rates_v1";
export const PRINT_ORDER_PREFIX = "print_order:";
export const RETOUCHING_FEE = 50;

export const FRAME_FINISHES = [
  "Classic Black Wood",
  "Royal Gold Border",
  "Teak / Brown Wood",
  "Frameless Acrylic Glass",
  "No Frame (Print Only)",
];

export const PRINT_ORDER_STATUSES: {
  id: PrintOrderStatus;
  label: string;
  hindi: string;
}[] = [
  { id: "new", label: "New Order", hindi: "Naya Order" },
  { id: "editing", label: "Editing / Retouch", hindi: "Editing Chal Rahi Hai" },
  { id: "printing", label: "Printing & Framing", hindi: "Print / Frame Ho Raha Hai" },
  { id: "ready", label: "Ready for Pickup", hindi: "Lene Ke Liye Ready" },
  { id: "delivered", label: "Delivered", hindi: "Deliver Ho Gaya" },
  { id: "cancelled", label: "Cancelled", hindi: "Cancel" },
];

export const DEFAULT_PRINT_CATALOG: PrintCatalogItem[] = [
  {
    id: "frame-8x12",
    name: "8x12 Laminated Photo Frame",
    size: "8 x 12 inch",
    category: "Frame",
    price: 350,
    unitLabel: "per frame",
    description: "HD matte/glossy print with waterproof lamination & wooden frame.",
    hasFrameFinish: true,
    popular: true,
  },
  {
    id: "frame-12x18",
    name: "12x18 Royal Wall Frame",
    size: "12 x 18 inch",
    category: "Frame",
    price: 650,
    unitLabel: "per frame",
    description: "Best for wedding couple portrait & living room wall display.",
    hasFrameFinish: true,
    popular: true,
  },
  {
    id: "frame-16x24",
    name: "16x24 Grand Collage / Portrait Frame",
    size: "16 x 24 inch",
    category: "Frame",
    price: 1250,
    unitLabel: "per frame",
    description: "Large luxury wall portrait or multi-photo birthday/anniversary collage.",
    hasFrameFinish: true,
  },
  {
    id: "acrylic-8x12",
    name: "8x12 Frameless Acrylic Glass Frame",
    size: "8 x 12 inch",
    category: "Frame",
    price: 750,
    unitLabel: "per frame",
    description: "Ultra-glossy modern UV acrylic print with wall studs.",
    hasFrameFinish: false,
  },
  {
    id: "print-4x6",
    name: "4x6 Glossy Photo Prints (Pack of 5)",
    size: "4 x 6 inch",
    category: "Print",
    price: 100,
    unitLabel: "per 5 prints",
    description: "Lab-quality waterproof glossy prints for home albums.",
    hasFrameFinish: false,
  },
  {
    id: "print-5x7",
    name: "5x7 Matte / Glossy Portrait Print",
    size: "5 x 7 inch",
    category: "Print",
    price: 45,
    unitLabel: "per print",
    description: "Crisp portrait print ready for table frames.",
    hasFrameFinish: false,
  },
  {
    id: "passport-16",
    name: "Passport Size Photos (16 Copies)",
    size: "35 x 45 mm",
    category: "Passport",
    price: 100,
    unitLabel: "per sheet",
    description: "Instant background cleanup + 16 studio-cut passport photos.",
    hasFrameFinish: false,
    popular: true,
  },
  {
    id: "restore-8x12",
    name: "Old Photo Restoration + 8x12 Frame",
    size: "8 x 12 inch",
    category: "Restoration",
    price: 550,
    unitLabel: "complete",
    description: "Scratch removal, HD face enhancement & brand new 8x12 frame.",
    hasFrameFinish: true,
  },
  {
    id: "gift-mug",
    name: "Custom Printed Ceramic Photo Mug",
    size: "11 oz Mug",
    category: "Gift",
    price: 300,
    unitLabel: "per mug",
    description: "Personalized birthday / anniversary photo coffee mug.",
    hasFrameFinish: false,
  },
];

export function mergePrintCatalog(raw: unknown): PrintCatalogItem[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_PRINT_CATALOG;
  const valid = raw.filter(
    (item): item is PrintCatalogItem =>
      Boolean(
        item &&
          typeof item === "object" &&
          typeof (item as PrintCatalogItem).id === "string" &&
          typeof (item as PrintCatalogItem).name === "string" &&
          typeof (item as PrintCatalogItem).price === "number"
      )
  );
  return valid.length > 0 ? valid : DEFAULT_PRINT_CATALOG;
}

export function normalizeWaNumber(phone?: string | null): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "919752579532";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function formatShortDateTime(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function buildUpiQrUrl(upiId: string, studioName: string, amount: number): string {
  const cleanUpi = (upiId || "").trim();
  if (!cleanUpi) return "";
  const cleanName = (studioName || "Suraj Studio").replace(/[^a-zA-Z0-9 ]/g, "").trim();
  const deepLink = `upi://pay?pa=${cleanUpi}&pn=${encodeURIComponent(cleanName)}&cu=INR${
    amount > 0 ? `&am=${Number(amount).toFixed(2)}` : ""
  }`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&ecc=M&margin=10&data=${encodeURIComponent(
    deepLink
  )}`;
}