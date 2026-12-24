export const BOOKING_STATUSES = [
  "new",
  "contacted",
  "confirmed",
  "done",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type Booking = {
  id: string;
  name: string;
  mobile: string;
  whatsapp: string | null;
  email: string | null;
  event_type: string;
  event_date: string;
  location: string;
  budget: string | null;
  message: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

/** wa.me needs digits with country code; assume India (+91) for 10-digit numbers. */
export function whatsappLink(phone: string | null | undefined) {
  let digits = (phone || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}`;
}

export function telLink(phone: string | null | undefined) {
  const cleaned = (phone || "").replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : null;
}
