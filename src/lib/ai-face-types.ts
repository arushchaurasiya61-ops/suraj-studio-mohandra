export type AiPrivacyMode = "full" | "selfie_only";
export type AiMatchStrictness = "strict" | "balanced" | "wide";

export interface AiEventConfig {
  enabled: boolean;
  privacyMode: AiPrivacyMode;
  requireLead: boolean;
  updatedAt: string;
}

export interface IndexedFaceEntry {
  photoId: string;
  descriptors: number[][]; // 128-d vectors rounded to 3 decimals
}

export interface AiFaceIndexStore {
  eventId: string;
  entries: Record<string, number[][]>; // photoId -> list of face descriptors
  updatedAt: string;
}

export interface AiGuestLead {
  id: string;
  eventId: string;
  eventName: string;
  name: string;
  phone: string;
  matchedCount: number;
  createdAt: string;
}

export const AI_CONFIG_PREFIX = "ai_face_config:";
export const AI_INDEX_PREFIX = "ai_face_index:";
export const AI_LEADS_PREFIX = "ai_guest_leads:";

export const DEFAULT_AI_CONFIG: AiEventConfig = {
  enabled: false,
  privacyMode: "full",
  requireLead: true,
  updatedAt: "",
};

export const STRICTNESS_THRESHOLDS: Record<AiMatchStrictness, number> = {
  strict: 0.48,
  balanced: 0.56,
  wide: 0.63,
};

export function quantizeDescriptor(vec: Float32Array | number[]): number[] {
  const out: number[] = new Array(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = Math.round(vec[i] * 1000) / 1000;
  }
  return out;
}

export function euclideanDistance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export function matchDescriptorAgainstIndex(
  selfieVec: ArrayLike<number>,
  entries: Record<string, number[][]>,
  threshold: number
): { photoId: string; distance: number }[] {
  const hits: { photoId: string; distance: number }[] = [];
  for (const [photoId, faces] of Object.entries(entries)) {
    if (!Array.isArray(faces) || faces.length === 0) continue;
    let best = Number.POSITIVE_INFINITY;
    for (const faceVec of faces) {
      if (!Array.isArray(faceVec) || faceVec.length < 64) continue;
      const dist = euclideanDistance(selfieVec, faceVec);
      if (dist < best) best = dist;
    }
    if (best <= threshold) {
      hits.push({ photoId, distance: best });
    }
  }
  hits.sort((x, y) => x.distance - y.distance);
  return hits;
}

export async function generateVenueStandeePng(params: {
  galleryUrl: string;
  eventName: string;
  eventCode: string;
  studioName: string;
  studioPhone: string;
  logoDataUrl?: string;
}): Promise<string> {
  const w = 1200;
  const h = 1680;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // Luxury dark obsidian background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#0b0906");
  bg.addColorStop(0.5, "#17120a");
  bg.addColorStop(1, "#090705");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Double royal gold border
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 42, w - 84, h - 84);
  ctx.strokeStyle = "rgba(212, 175, 55, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, w - 120, h - 120);

  const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Image load failed"));
      img.src = src;
    });

  let topCursor = 125;

  // Optional Studio Logo
  if (params.logoDataUrl) {
    try {
      const logo = await loadImage(params.logoDataUrl);
      const logoH = 110;
      const logoW = Math.min(260, Math.round((logo.naturalWidth / Math.max(1, logo.naturalHeight)) * logoH));
      ctx.drawImage(logo, (w - logoW) / 2, topCursor, logoW, logoH);
      topCursor += logoH + 30;
    } catch {
      topCursor += 20;
    }
  }

  // Studio Name
  ctx.textAlign = "center";
  ctx.fillStyle = "#facc15";
  ctx.font = "700 34px Georgia, serif";
  ctx.fillText(params.studioName.toUpperCase(), w / 2, topCursor);
  topCursor += 56;

  // Headline
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 58px Georgia, serif";
  ctx.fillText("FIND YOUR PHOTOS", w / 2, topCursor);
  topCursor += 58;

  ctx.fillStyle = "#fde68a";
  ctx.font = "600 30px system-ui, sans-serif";
  ctx.fillText("SCAN QR  •  TAKE A SELFIE  •  INSTANT PHOTOS", w / 2, topCursor);
  topCursor += 60;

  // Event Name
  ctx.fillStyle = "#e5e7eb";
  ctx.font = "700 40px Georgia, serif";
  ctx.fillText(params.eventName.slice(0, 38), w / 2, topCursor);
  topCursor += 44;

  if (params.eventCode) {
    ctx.fillStyle = "#d4af37";
    ctx.font = "600 24px monospace";
    ctx.fillText(`EVENT CODE: ${params.eventCode}`, w / 2, topCursor);
    topCursor += 50;
  }

  // White QR Card Frame
  const qrBoxSize = 620;
  const qrX = (w - qrBoxSize) / 2;
  const qrY = topCursor + 10;

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 28);
  ctx.fill();

  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 5;
  ctx.stroke();

  const qrSrc = `/api/gallery/qr?url=${encodeURIComponent(params.galleryUrl)}`;
  const qrImg = await loadImage(qrSrc);
  ctx.drawImage(qrImg, qrX + 36, qrY + 36, qrBoxSize - 72, qrBoxSize - 72);

  // Instructions below QR
  let footY = qrY + qrBoxSize + 84;
  ctx.fillStyle = "#fde68a";
  ctx.font = "700 30px system-ui, sans-serif";
  ctx.fillText("HOW TO GET YOUR EVENT PHOTOS:", w / 2, footY);
  footY += 48;

  ctx.fillStyle = "#d1d5db";
  ctx.font = "500 26px system-ui, sans-serif";
  ctx.fillText("1. Open phone camera & scan this QR code", w / 2, footY);
  footY += 40;
  ctx.fillText("2. Enter your Name & WhatsApp + click a Selfie", w / 2, footY);
  footY += 40;
  ctx.fillText("3. AI instantly finds all your photos from this event!", w / 2, footY);
  footY += 76;

  ctx.fillStyle = "#d4af37";
  ctx.font = "700 26px system-ui, sans-serif";
  ctx.fillText(
    `${params.studioName}${params.studioPhone ? `  •  ${params.studioPhone}` : ""}`,
    w / 2,
    Math.min(h - 90, footY)
  );

  return canvas.toDataURL("image/png");
}