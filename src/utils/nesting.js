/**
 * Motor de Imposición Visual y Algoritmo de Corte (Pliegos y Bobinas)
 * Evalúa orientación normal (0°) y rotada (90°) maximizando poses útiles.
 */

export function calculateSheetNesting({
  sheetWidthMm,
  sheetHeightMm,
  pieceWidthMm,
  pieceHeightMm,
  pinzaMarginMm = 10,
  lateralMarginMm = 5,
  gutterMm = 3,
}) {
  const sW = Math.max(10, Number(sheetWidthMm) || 650);
  const sH = Math.max(10, Number(sheetHeightMm) || 950);
  const pW = Math.max(5, Number(pieceWidthMm) || 90);
  const pH = Math.max(5, Number(pieceHeightMm) || 50);
  const pinza = Math.max(0, Number(pinzaMarginMm) || 0);
  const lat = Math.max(0, Number(lateralMarginMm) || 0);
  const gap = Math.max(0, Number(gutterMm) || 0);

  const usableW = Math.max(0, sW - lat * 2);
  const usableH = Math.max(0, sH - pinza - lat);

  const fitGrid = (itemW, itemH) => {
    if (itemW > usableW || itemH > usableH) {
      return { cols: 0, rows: 0, count: 0, itemW, itemH };
    }
    const cols = Math.floor((usableW + gap) / (itemW + gap));
    const rows = Math.floor((usableH + gap) / (itemH + gap));
    return {
      cols: Math.max(0, cols),
      rows: Math.max(0, rows),
      count: Math.max(0, cols * rows),
      itemW,
      itemH,
    };
  };

  const normal = fitGrid(pW, pH);
  const rotated = fitGrid(pH, pW);

  const best = rotated.count > normal.count
    ? { ...rotated, rotated: true }
    : { ...normal, rotated: false };

  const placements = [];
  const startX = lat;
  const startY = lat; // margen superior lateral; la pinza queda abajo en el borde de entrada

  for (let r = 0; r < best.rows; r++) {
    for (let c = 0; c < best.cols; c++) {
      placements.push({
        x: startX + c * (best.itemW + gap),
        y: startY + r * (best.itemH + gap),
        width: best.itemW,
        height: best.itemH,
        index: r * best.cols + c + 1,
      });
    }
  }

  const sheetArea = sW * sH;
  const usedArea = best.count * (pW * pH);
  const utilizationPct = sheetArea > 0 ? Number(((usedArea / sheetArea) * 100).toFixed(2)) : 0;
  const wastePct = Number((100 - utilizationPct).toFixed(2));

  return {
    mode: 'PLIEGO',
    sheetWidthMm: sW,
    sheetHeightMm: sH,
    usableWidthMm: usableW,
    usableHeightMm: usableH,
    pinzaMarginMm: pinza,
    lateralMarginMm: lat,
    gutterMm: gap,
    pieceWidthMm: pW,
    pieceHeightMm: pH,
    rotated: best.rotated,
    cols: best.cols,
    rows: best.rows,
    posesPerSheet: best.count,
    normalCount: normal.count,
    rotatedCount: rotated.count,
    utilizationPct,
    wastePct,
    placements,
  };
}

export function calculateRollNesting({
  rollWidthMm,
  pieceWidthMm,
  pieceHeightMm,
  quantity = 1,
  lateralMarginMm = 15,
  gutterMm = 5,
}) {
  const rW = Math.max(50, Number(rollWidthMm) || 1600);
  const pW = Math.max(10, Number(pieceWidthMm) || 500);
  const pH = Math.max(10, Number(pieceHeightMm) || 500);
  const qty = Math.max(1, Number(quantity) || 1);
  const lat = Math.max(0, Number(lateralMarginMm) || 0);
  const gap = Math.max(0, Number(gutterMm) || 0);

  const usableW = Math.max(0, rW - lat * 2);

  const calcOrientation = (w, h, isRot) => {
    if (w > usableW) return null;
    const across = Math.max(1, Math.floor((usableW + gap) / (w + gap)));
    const rows = Math.ceil(qty / across);
    const totalLengthMm = rows * h + Math.max(0, rows - 1) * gap + lat * 2;
    const totalRollArea = rW * totalLengthMm;
    const totalUsedArea = qty * (pW * pH);
    const utilizationPct = totalRollArea > 0 ? Number(((totalUsedArea / totalRollArea) * 100).toFixed(2)) : 0;
    return {
      rotated: isRot,
      across,
      rows,
      itemW: w,
      itemH: h,
      totalLengthMm,
      totalLinearMeters: Number((totalLengthMm / 1000).toFixed(3)),
      totalSquareMeters: Number(((rW * totalLengthMm) / 1_000_000).toFixed(3)),
      netPrintedSqm: Number((totalUsedArea / 1_000_000).toFixed(3)),
      utilizationPct,
      wastePct: Number((100 - utilizationPct).toFixed(2)),
    };
  };

  const optNormal = calcOrientation(pW, pH, false);
  const optRotated = calcOrientation(pH, pW, true);

  let best = optNormal;
  if (!best && optRotated) best = optRotated;
  else if (optNormal && optRotated) {
    best = optRotated.totalLengthMm < optNormal.totalLengthMm ? optRotated : optNormal;
  }

  if (!best) {
    return {
      mode: 'BOBINA',
      error: 'La pieza excede el ancho útil de la bobina seleccionada.',
      rollWidthMm: rW,
      usableWidthMm: usableW,
      lateralMarginMm: lat,
      gutterMm: gap,
      posesPerSheet: 0,
      utilizationPct: 0,
      wastePct: 100,
      totalLengthMm: 0,
      totalLinearMeters: 0,
      totalSquareMeters: 0,
      netPrintedSqm: 0,
      placements: [],
    };
  }

  const previewRows = Math.min(best.rows, 6);
  const previewLengthMm = previewRows * best.itemH + Math.max(0, previewRows - 1) * gap + lat * 2;
  const placements = [];
  let count = 0;
  for (let r = 0; r < previewRows; r++) {
    for (let c = 0; c < best.across; c++) {
      count++;
      if (count > qty) break;
      placements.push({
        x: lat + c * (best.itemW + gap),
        y: lat + r * (best.itemH + gap),
        width: best.itemW,
        height: best.itemH,
        index: count,
      });
    }
  }

  return {
    mode: 'BOBINA',
    rollWidthMm: rW,
    sheetWidthMm: rW,
    sheetHeightMm: previewLengthMm,
    usableWidthMm: usableW,
    lateralMarginMm: lat,
    pinzaMarginMm: 0,
    gutterMm: gap,
    pieceWidthMm: pW,
    pieceHeightMm: pH,
    rotated: best.rotated,
    cols: best.across,
    rows: best.rows,
    posesPerSheet: best.across,
    totalLengthMm: best.totalLengthMm,
    totalLinearMeters: best.totalLinearMeters,
    totalSquareMeters: best.totalSquareMeters,
    netPrintedSqm: best.netPrintedSqm,
    utilizationPct: best.utilizationPct,
    wastePct: best.wastePct,
    placements,
  };
}
