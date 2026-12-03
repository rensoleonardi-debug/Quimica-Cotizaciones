import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSheetNesting, calculateRollNesting } from './nesting.js';
import { calculateHybridQuoteItem, calculateQuantityScales } from './pricingEngine.js';

test('calculateSheetNesting picks optimal 0 vs 90 rotation and computes utilization', () => {
  const res = calculateSheetNesting({
    sheetWidthMm: 650,
    sheetHeightMm: 950,
    pieceWidthMm: 148,
    pieceHeightMm: 210,
    pinzaMarginMm: 12,
    lateralMarginMm: 6,
    gutterMm: 3,
  });
  assert.ok(res.posesPerSheet >= 16, `Expected at least 16 poses, got ${res.posesPerSheet}`);
  assert.ok(res.utilizationPct > 60 && res.utilizationPct < 100);
  assert.equal(Number((res.utilizationPct + res.wastePct).toFixed(2)), 100);
});

test('calculateRollNesting minimizes linear length across roll width', () => {
  const res = calculateRollNesting({
    rollWidthMm: 1600,
    pieceWidthMm: 1000,
    pieceHeightMm: 700,
    quantity: 4,
    lateralMarginMm: 15,
    gutterMm: 5,
  });
  assert.equal(res.mode, 'BOBINA');
  assert.equal(res.posesPerSheet, 2); // rotated 700mm x 2 = 1400mm fits inside 1570mm
  assert.equal(res.rotated, true);
  assert.ok(res.totalLinearMeters > 1.5);
});

test('calculateHybridQuoteItem calculates Offset cost + margin and finishing units', () => {
  const res = calculateHybridQuoteItem({
    motor: 'OFFSET',
    sustrato: { id: 1, tipo_formato: 'PLIEGO', ancho_mm: 650, alto_mm: 950, margen_pinza_mm: 12, margen_lateral_mm: 6, costo_unitario: 185 },
    maquina: { id: 1, costo_hora: 18500, costo_plancha: 6200, costo_pasada_millar: 9500, velocidad_pliegos_hora: 6000 },
    anchoMm: 148,
    altoMm: 210,
    cantidad: 1000,
    mermaPct: 6,
    coloresFrente: 4,
    coloresDorso: 4,
    margenDeseadoPct: 40,
    terminaciones: [
      { id: 1, nombre: 'Plastificado Mate', unidad: 'pliego', costo_unitario: 55, precio_unitario: 140 },
    ],
  });
  assert.ok(res.costoTecnico > 50000);
  assert.ok(res.subtotalVenta > res.costoTecnico);
  assert.equal(Number((res.subtotalVenta - res.costoTecnico).toFixed(2)), res.utilidadItem);
});

test('calculateQuantityScales produces decreasing unit prices for higher volumes', () => {
  const scales = calculateQuantityScales(
    {
      motor: 'OFFSET',
      sustrato: { tipo_formato: 'PLIEGO', ancho_mm: 650, alto_mm: 950, margen_pinza_mm: 12, margen_lateral_mm: 6, costo_unitario: 185 },
      maquina: { costo_hora: 18500, costo_plancha: 6200, costo_pasada_millar: 9500, velocidad_pliegos_hora: 6000 },
      anchoMm: 148,
      altoMm: 210,
      mermaPct: 6,
      coloresFrente: 4,
      coloresDorso: 0,
      margenDeseadoPct: 40,
    },
    [500, 1000, 2500]
  );
  assert.equal(scales.length, 3);
  assert.ok(scales[1].precioUnitario < scales[0].precioUnitario);
  assert.ok(scales[2].precioUnitario < scales[1].precioUnitario);
});
