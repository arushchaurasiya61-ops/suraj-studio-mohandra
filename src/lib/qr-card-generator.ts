import QRCode from "qrcode";

export interface LuxuryQrCardOptions {
  url: string;
  coupleName: string;
  subtitle?: string;
  footerTitle?: string;
  footerSubtitle?: string;
  studioName?: string;
  studioPhone?: string;
  logoDataUrl?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacing: number
) {
  const chars = Array.from(text);
  if (chars.length === 0) return;
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + letterSpacing * (chars.length - 1);
  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = "left";
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacing;
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Logo image failed to load"));
    img.src = src;
  });
}

function isFinderCell(row: number, col: number, size: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= size - 7;
  const inBottomLeft = row >= size - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number
) {
  const outer = cell * 7;
  const mid = cell * 5;
  const inner = cell * 3;

  ctx.fillStyle = "#0a0a0a";
  drawRoundedRect(ctx, x, y, outer, outer, cell * 1.45);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  drawRoundedRect(ctx, x + cell, y + cell, mid, mid, cell * 0.9);
  ctx.fill();

  ctx.fillStyle = "#0a0a0a";
  drawRoundedRect(ctx, x + cell * 2, y + cell * 2, inner, inner, cell * 0.6);
  ctx.fill();
}

export async function generateLuxuryQrCard(
  opts: LuxuryQrCardOptions
): Promise<string> {
  const W = 1000;
  const H = 1340;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  // Metallic gold gradient
  const goldGrad = ctx.createLinearGradient(0, 0, W, H);
  goldGrad.addColorStop(0, "#f9e7a2");
  goldGrad.addColorStop(0.22, "#c89632");
  goldGrad.addColorStop(0.5, "#fff2bd");
  goldGrad.addColorStop(0.76, "#b98524");
  goldGrad.addColorStop(1, "#f2d67c");

  // 1. Matte black rounded card body
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#171512");
  bgGrad.addColorStop(0.5, "#100f0d");
  bgGrad.addColorStop(1, "#0a0908");

  drawRoundedRect(ctx, 18, 18, W - 36, H - 36, 74);
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // 2. Thick outer gold border
  ctx.lineWidth = 14;
  ctx.strokeStyle = goldGrad;
  ctx.stroke();

  // 3. Thin inner gold border
  drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 48);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(218, 175, 84, 0.72)";
  ctx.stroke();

  // 4. Top decorative gold line
  const lineGrad = ctx.createLinearGradient(110, 0, W - 110, 0);
  lineGrad.addColorStop(0, "rgba(218,175,84,0.22)");
  lineGrad.addColorStop(0.5, "rgba(246,216,130,0.88)");
  lineGrad.addColorStop(1, "rgba(218,175,84,0.22)");
  ctx.fillStyle = lineGrad;
  ctx.fillRect(112, 106, W - 224, 3);

  // 5. Couple Name
  const heading = (opts.coupleName || "WEDDING ALBUM").trim().toUpperCase();
  let fontSize = 60;
  ctx.textBaseline = "middle";
  while (fontSize > 30) {
    ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
    if (ctx.measureText(heading).width <= W - 190) break;
    fontSize -= 2;
  }
  ctx.fillStyle = goldGrad;
  ctx.textAlign = "center";
  ctx.fillText(heading, W / 2, 162);

  // 6. Subtitle ("WEDDING ALBUM")
  const subText = (opts.subtitle || "WEDDING ALBUM").trim().toUpperCase();
  ctx.font = '600 25px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = "#cfa955";
  drawTrackedText(ctx, subText, W / 2, 214, 6);

  // 7. White QR container with metallic gold frame
  const boxX = 114;
  const boxY = 262;
  const boxW = W - 228;
  const boxH = 706;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 48);
  ctx.fillStyle = "#faf8f4";
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, boxX + 20, boxY + 20, boxW - 40, boxH - 40, 34);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 48);
  ctx.lineWidth = 10;
  ctx.strokeStyle = goldGrad;
  ctx.stroke();

  // 8. High Error-Correction Dot-Style QR Matrix
  const qr = QRCode.create(opts.url, { errorCorrectionLevel: "H" });
  const moduleCount = qr.modules.size;
  const qrSize = 588;
  const cell = qrSize / moduleCount;
  const qrOriginX = (W - qrSize) / 2;
  const qrOriginY = boxY + (boxH - qrSize) / 2;

  const logoModules = Math.ceil(moduleCount * 0.24);
  const logoStart = Math.floor((moduleCount - logoModules) / 2);
  const logoEnd = logoStart + logoModules;

  drawFinderEye(ctx, qrOriginX, qrOriginY, cell);
  drawFinderEye(ctx, qrOriginX + (moduleCount - 7) * cell, qrOriginY, cell);
  drawFinderEye(ctx, qrOriginX, qrOriginY + (moduleCount - 7) * cell, cell);

  ctx.fillStyle = "#0a0a0a";
  const dotRadius = cell * 0.44;
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (isFinderCell(r, c, moduleCount)) continue;
      if (r >= logoStart && r < logoEnd && c >= logoStart && c < logoEnd) {
        continue;
      }
      if (!qr.modules.get(r, c)) continue;

      const cx = qrOriginX + c * cell + cell / 2;
      const cy = qrOriginY + r * cell + cell / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 9. Center Logo Badge
  const badgeOuter = Math.round(qrSize * 0.245);
  const badgeInner = badgeOuter - 20;
  const badgeX = W / 2 - badgeOuter / 2;
  const badgeY = qrOriginY + qrSize / 2 - badgeOuter / 2;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = 14;
  drawRoundedRect(ctx, badgeX, badgeY, badgeOuter, badgeOuter, 26);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  const innerX = W / 2 - badgeInner / 2;
  const innerY = qrOriginY + qrSize / 2 - badgeInner / 2;
  drawRoundedRect(ctx, innerX, innerY, badgeInner, badgeInner, 20);
  ctx.fillStyle = "#070707";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(234, 179, 8, 0.55)";
  ctx.stroke();

  let logoDrawn = false;
  if (opts.logoDataUrl) {
    try {
      const logoImg = await loadImage(opts.logoDataUrl);
      const pad = 12;
      const maxBox = badgeInner - pad * 2;
      const scale = Math.min(maxBox / logoImg.naturalWidth, maxBox / logoImg.naturalHeight);
      const drawW = logoImg.naturalWidth * scale;
      const drawH = logoImg.naturalHeight * scale;
      ctx.save();
      drawRoundedRect(ctx, innerX + 2, innerY + 2, badgeInner - 4, badgeInner - 4, 18);
      ctx.clip();
      ctx.drawImage(
        logoImg,
        W / 2 - drawW / 2,
        qrOriginY + qrSize / 2 - drawH / 2,
        drawW,
        drawH
      );
      ctx.restore();
      logoDrawn = true;
    } catch {
      logoDrawn = false;
    }
  }

  if (!logoDrawn) {
    ctx.fillStyle = goldGrad;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 54px Georgia, "Times New Roman", serif';
    ctx.fillText("SS", W / 2, qrOriginY + qrSize / 2 - 6);
    ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = "#e5c36b";
    drawTrackedText(ctx, "STUDIO", W / 2, qrOriginY + qrSize / 2 + 34, 2.5);
  }

  // 10. Divider below QR box
  ctx.fillStyle = lineGrad;
  ctx.fillRect(112, 1004, W - 224, 3);

  // 11. "SCAN TO VIEW" + "YOUR DIGITAL ALBUM"
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = goldGrad;
  ctx.font = '700 52px Georgia, "Times New Roman", serif';
  ctx.fillText(
    (opts.footerTitle || "SCAN TO VIEW").trim().toUpperCase(),
    W / 2,
    1056
  );

  ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = "#c9a452";
  drawTrackedText(
    ctx,
    (opts.footerSubtitle || "YOUR DIGITAL ALBUM").trim().toUpperCase(),
    W / 2,
    1102,
    5
  );

  // 12. Studio Name & Mobile Footer Strip
  const studioName = (opts.studioName || "SURAJ STUDIO MOHANDRA").trim().toUpperCase();
  const studioPhone = (opts.studioPhone || "").trim();

  // Subtle gold accent separator
  const smallLine = ctx.createLinearGradient(280, 0, W - 280, 0);
  smallLine.addColorStop(0, "rgba(218,175,84,0)");
  smallLine.addColorStop(0.5, "rgba(246,216,130,0.75)");
  smallLine.addColorStop(1, "rgba(218,175,84,0)");
  ctx.fillStyle = smallLine;
  ctx.fillRect(260, 1138, W - 520, 2);

  // Auto-fit Studio Name
  let studioSize = 30;
  while (studioSize > 18) {
    ctx.font = `700 ${studioSize}px Georgia, "Times New Roman", serif`;
    if (ctx.measureText(studioName).width <= W - 180) break;
    studioSize -= 2;
  }
  ctx.textAlign = "center";
  ctx.fillStyle = goldGrad;
  ctx.fillText(studioName, W / 2, studioPhone ? 1184 : 1202);

  if (studioPhone) {
    ctx.font = '600 25px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = "#ead391";
    drawTrackedText(ctx, `MOB: ${studioPhone}`, W / 2, 1230, 3);
  }

  return canvas.toDataURL("image/png");
}