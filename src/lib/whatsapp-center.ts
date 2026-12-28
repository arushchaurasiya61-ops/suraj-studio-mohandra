export type WaTemplateCategory =
  | "inquiry"
  | "booking"
  | "gallery"
  | "album"
  | "payment"
  | "print"
  | "invitation"
  | "occasion";

export type WaContactSource =
  | "event"
  | "inquiry"
  | "print"
  | "invitation"
  | "billing";

export interface WaTemplate {
  id: string;
  name: string;
  category: WaTemplateCategory;
  body: string;
  isCustom?: boolean;
}

export interface WaSentLog {
  id: string;
  contactKey: string;
  contactName: string;
  phone: string;
  templateId: string;
  templateName: string;
  messagePreview: string;
  sentAt: string;
}

export interface WaCenterConfig {
  reviewUrl: string;
}

export interface WaContactItem {
  key: string;
  source: WaContactSource;
  name: string;
  phone: string;
  subtitle: string;
  badge: string;
  eventName: string;
  eventCode: string;
  eventDate: string;
  venue: string;
  galleryUrl: string;
  trackUrl: string;
  inviteUrl: string;
  flipbookUrl: string;
  orderCode: string;
  productName: string;
  deliveryDate: string;
  amount: number;
  selectionCount: number;
  photoCount: number;
  anniversaryDays: number | null;
  needsFollowUp: boolean;
}

export interface WaStudioInfo {
  studioName: string;
  studioPhone: string;
  studioAddress: string;
  upiId: string;
  reviewUrl: string;
}

export const WA_TEMPLATES_KEY = "whatsapp_templates_v1";
export const WA_LOGS_KEY = "whatsapp_logs_v1";
export const WA_CONFIG_KEY = "whatsapp_center_config_v1";

export const WA_CATEGORY_LABELS: { id: WaTemplateCategory | "all"; label: string }[] = [
  { id: "all", label: "All Templates" },
  { id: "inquiry", label: "Inquiry" },
  { id: "booking", label: "Booking" },
  { id: "gallery", label: "Gallery & Selection" },
  { id: "album", label: "Album Status" },
  { id: "payment", label: "Payment / UPI" },
  { id: "print", label: "Frames & Prints" },
  { id: "invitation", label: "E-Invite / Flipbook" },
  { id: "occasion", label: "Review & Wishes" },
];

export const WA_PLACEHOLDERS: { token: string; desc: string }[] = [
  { token: "{{client_name}}", desc: "Client Name" },
  { token: "{{event_name}}", desc: "Event / Function" },
  { token: "{{event_code}}", desc: "Event Code" },
  { token: "{{event_date}}", desc: "Event Date" },
  { token: "{{venue}}", desc: "Venue / Location" },
  { token: "{{gallery_url}}", desc: "Gallery Link" },
  { token: "{{track_url}}", desc: "Order Track Link" },
  { token: "{{invite_url}}", desc: "Wedding Invite Link" },
  { token: "{{flipbook_url}}", desc: "3D Flipbook Link" },
  { token: "{{order_code}}", desc: "Print Order ID" },
  { token: "{{product_name}}", desc: "Frame / Print Item" },
  { token: "{{delivery_date}}", desc: "Delivery Date" },
  { token: "{{amount}}", desc: "Amount (Rs.)" },
  { token: "{{upi_id}}", desc: "Studio UPI ID" },
  { token: "{{review_url}}", desc: "Google Review Link" },
  { token: "{{studio_name}}", desc: "Studio Name" },
  { token: "{{studio_phone}}", desc: "Studio Phone" },
];

export const DEFAULT_WA_TEMPLATES: WaTemplate[] = [
  {
    id: "inq-welcome",
    name: "New Inquiry Follow-up",
    category: "inquiry",
    body: "Namaste *{{client_name}}* ji!\n*{{studio_name}}* mein sampark karne ke liye dhanyawad.\n\nAapke *{{event_name}}* ({{event_date}}) ke liye hamare paas Photography, Candid, Cinematic Film aur Drone ke best packages uplabdh hain.\n\nBataiye kis samay call par package details share karein? Sample albums studio par bhi dekh sakte hain.\n\nRegards,\n{{studio_name}} ({{studio_phone}})",
  },
  {
    id: "book-confirm",
    name: "Booking Confirmed + Tracker",
    category: "booking",
    body: "Badhai ho *{{client_name}}* ji!\nAapke *{{event_name}}* ki date hamare studio par confirm ho gayi hai.\n\nEvent Code: *{{event_code}}*\nEvent Date: *{{event_date}}*\nVenue: {{venue}}\n\nApne shoot, photos aur album ka live status kabhi bhi yahan check karein:\n{{track_url}}\n\nThank you for trusting *{{studio_name}}*!",
  },
  {
    id: "gal-ready",
    name: "Gallery Ready for Photo Selection",
    category: "gallery",
    body: "Namaste *{{client_name}}* ji!\nAapke *{{event_name}}* ki saari photos online gallery mein upload ho chuki hain.\n\nGallery Link:\n{{gallery_url}}\n\nEvent Code: *{{event_code}}*\n\nKaise select karein:\n1. Link kholkar pasand ki photos par *+* dabayein\n2. Cover photo par *Cover* star lagayein\n3. Editing note ho to *+ Note* mein likh dein\n4. Complete hone par *Submit Selection* button dabayein\n\nKoi dikkat ho to reply karein - *{{studio_name}}*",
  },
  {
    id: "gal-reminder",
    name: "Photo Selection Pending Reminder",
    category: "gallery",
    body: "Namaste *{{client_name}}* ji,\nEk chhota reminder - aapke *{{event_name}}* ({{event_code}}) ki album photo selection abhi pending hai.\n\nSelection link:\n{{gallery_url}}\n\nJaldi photo select karke submit kar dein taaki hum aapke Karizma album ki designing start kar sakein.\n\nDhanyawad,\n*{{studio_name}}*",
  },
  {
    id: "alb-designing",
    name: "Album Designing Started",
    category: "album",
    body: "Namaste *{{client_name}}* ji!\nAapki album photo selection humein mil gayi hai aur *{{event_name}}* ke album ki designing start ho chuki hai.\n\nExpected Delivery: *{{delivery_date}}*\nLive Track Link:\n{{track_url}}\n\nDesign ready hote hi aapko update kar denge!\n*{{studio_name}}*",
  },
  {
    id: "alb-ready",
    name: "Album Ready for Pickup",
    category: "album",
    body: "Khushkhabri *{{client_name}}* ji!\nAapka *{{event_name}}* ({{event_code}}) ka album / deliverables studio par pickup ke liye bilkul READY hain.\n\nPickup Address: {{studio_name}}, {{studio_address}}\nPending Balance (if any): *{{amount}}*\n\nAane se pehle ek baar call/message kar dein: {{studio_phone}}\nDhanyawad!",
  },
  {
    id: "pay-reminder",
    name: "Gentle Payment Reminder + UPI",
    category: "payment",
    body: "Namaste *{{client_name}}* ji,\nAapke *{{event_name}}* ({{event_code}}) ka pending balance *{{amount}}* abhi baki hai.\n\nUPI ID: *{{upi_id}}*\n\nKripya UPI (PhonePe / GPay / Paytm) se payment karke screenshot yahan bhej dein. Dhanyawad!\n\n*{{studio_name}}* ({{studio_phone}})",
  },
  {
    id: "print-ready",
    name: "Photo Frame / Print Order Ready",
    category: "print",
    body: "Namaste *{{client_name}}* ji!\nAapka photo frame / print order *{{order_code}}* ({{product_name}}) taiyaar ho gaya hai.\n\nTotal Amount: *{{amount}}*\nPickup: {{studio_name}}, {{studio_address}}\n\nKripya studio se apna frame receive kar lein. Dhanyawad!",
  },
  {
    id: "inv-share",
    name: "Digital Wedding Invitation Link",
    category: "invitation",
    body: "Namaste *{{client_name}}* ji!\nAapka Royal Digital Wedding Invitation ban kar ready hai:\n\n{{invite_url}}\n\nIse apne family & friends ke saath WhatsApp par share kar sakte hain (isme Events, Google Maps aur live RSVP sab shamil hai).\n\nKoi change karwana ho to bataiye - *{{studio_name}}*",
  },
  {
    id: "flip-share",
    name: "3D Flipbook E-Album Share",
    category: "invitation",
    body: "Namaste *{{client_name}}* ji!\nAapke *{{event_name}}* ka 3D Flipbook E-Album ready hai:\n\n{{flipbook_url}}\n\nPhone par bilkul asli album ki tarah pages palat kar dekhein aur doston/rishtedaron ke saath share karein!\n\n*{{studio_name}}*",
  },
  {
    id: "occ-review",
    name: "Google Review Request (5-Star)",
    category: "occasion",
    body: "Namaste *{{client_name}}* ji!\nUmeed hai aapko *{{studio_name}}* ki photos, video aur album service pasand aayi hogi.\n\nAgar aapke paas 30 second hon to kripya Google par humein apna feedback / 5-star review zaroor dein - isse hamara local business aur aage badhta hai:\n{{review_url}}\n\nBahut bahut dhanyawad!",
  },
  {
    id: "occ-anniversary",
    name: "Wedding Anniversary Wish",
    category: "occasion",
    body: "Happy Anniversary *{{client_name}}* ji!\n*{{studio_name}}* parivar ki taraf se aapko shaadi ki saalgirah ki dher saari shubhkamnayein.\n\nAapki yaadgaar photos kabhi bhi yahan dekh sakte hain:\n{{gallery_url}}\n\nKisi bhi family function, birthday ya frame print ke liye humein zaroor yaad rakhein - {{studio_phone}}",
  },
];

export function mergeWaTemplates(raw: unknown): WaTemplate[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_WA_TEMPLATES;
  const valid = raw.filter(
    (t): t is WaTemplate =>
      Boolean(
        t &&
          typeof t === "object" &&
          typeof (t as WaTemplate).id === "string" &&
          typeof (t as WaTemplate).name === "string" &&
          typeof (t as WaTemplate).body === "string"
      )
  );
  return valid.length > 0 ? valid : DEFAULT_WA_TEMPLATES;
}

export function normalizeIndianWa(phone?: string | null): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export function formatWaDate(iso?: string | null): string {
  if (!iso) return "TBC";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return iso;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${m[3]} ${months[Number(m[2]) - 1] || m[2]} ${m[1]}`;
}

export function computeDaysUntilAnniversary(iso?: string | null): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || "").trim());
  if (!m) return null;
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), month, day);
  const diffDays = Math.round((next.getTime() - today.getTime()) / 86400000);
  if (diffDays < -3) {
    next = new Date(now.getFullYear() + 1, month, day);
    return Math.round((next.getTime() - today.getTime()) / 86400000);
  }
  return diffDays;
}

export function renderWaTemplate(
  body: string,
  contact: WaContactItem | null,
  studio: WaStudioInfo
): string {
  const rupeeAmount =
    contact && contact.amount > 0
      ? `\u20B9${contact.amount.toLocaleString("en-IN")}`
      : "\u20B90";

  const replacements: Record<string, string> = {
    "{{client_name}}": contact?.name || "Sir/Ma'am",
    "{{event_name}}": contact?.eventName || "Event",
    "{{event_code}}": contact?.eventCode || "-",
    "{{event_date}}": contact?.eventDate ? formatWaDate(contact.eventDate) : "-",
    "{{venue}}": contact?.venue || studio.studioAddress || "Mohandra",
    "{{gallery_url}}": contact?.galleryUrl || "https://suraj-studio-mohandra.vercel.app/gallery",
    "{{track_url}}": contact?.trackUrl || "https://suraj-studio-mohandra.vercel.app/track",
    "{{invite_url}}": contact?.inviteUrl || "-",
    "{{flipbook_url}}": contact?.flipbookUrl || "-",
    "{{order_code}}": contact?.orderCode || "-",
    "{{product_name}}": contact?.productName || "Photo Frame",
    "{{delivery_date}}": contact?.deliveryDate ? formatWaDate(contact.deliveryDate) : "Soon",
    "{{amount}}": rupeeAmount,
    "{{upi_id}}": studio.upiId || "Configure UPI in Settings",
    "{{review_url}}": studio.reviewUrl || "https://suraj-studio-mohandra.vercel.app",
    "{{studio_name}}": studio.studioName || "Suraj Studio Mohandra",
    "{{studio_phone}}": studio.studioPhone || "9752579532",
    "{{studio_address}}": studio.studioAddress || "Mohandra, Panna, MP",
  };

  let out = body;
  for (const [token, val] of Object.entries(replacements)) {
    out = out.split(token).join(val);
  }
  return out;
}

export function buildWaUrl(phone: string, text: string): string {
  const num = normalizeIndianWa(phone);
  const encoded = encodeURIComponent(text);
  return num ? `https://wa.me/${num}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}