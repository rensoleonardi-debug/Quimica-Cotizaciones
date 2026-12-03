import { calculateSheetNesting, calculateRollNesting } from './nesting.js';

/**
 * Calcula los procesos de terminación seleccionados según su unidad propia.
 */
export function calculateFinishingCosts({
  terminaciones = [],
  cantidad = 1,
  pliegosTotales = 1,
  areaM2Total = 1,
}) {
  let costoTotal = 0;
  let precioTotal = 0;
  const detalle = [];

  for (const proc of terminaciones) {
    const cu = Number(proc.costo_unitario) || 0;
    const pu = Number(proc.precio_unitario) || 0;
    let factor = 1;

    if (proc.unidad === 'pliego') {
      factor = Math.max(1, pliegosTotales);
    } else if (proc.unidad === 'millar') {
      factor = Math.max(1, Math.ceil(cantidad / 1000));
    } else if (proc.unidad === 'm2') {
      factor = Math.max(0.25, areaM2Total);
    } else {
      factor = 1; // fijo
    }

    const costoAplicado = Number((cu * factor).toFixed(2));
    const precioAplicado = Number((pu * factor).toFixed(2));
    costoTotal += costoAplicado;
    precioTotal += precioAplicado;
    detalle.push({
      id: proc.id,
      nombre: proc.nombre,
      unidad: proc.unidad,
      factor,
      costoAplicado,
      precioAplicado,
    });
  }

  return {
    costoTerminaciones: Number(costoTotal.toFixed(2)),
    precioTerminaciones: Number(precioTotal.toFixed(2)),
    detalle,
  };
}

/**
 * Motor Híbrido de Cotización:
 * - OFFSET: Costo Real (papel + demasía + planchas + pasadas + tintas + terminaciones) + Margen deseado
 * - DIGITAL / GRAN_FORMATO / DTF / SUBLIMACION: Lista de precios (Minorista/Gremio) - Costo interno = Rentabilidad real
 */
export function calculateHybridQuoteItem(params) {
  const {
    motor = 'OFFSET',
    sustrato,
    maquina,
    anchoMm = 90,
    altoMm = 50,
    cantidad = 1000,
    mermaPct = 6,
    coloresFrente = 4,
    coloresDorso = 0,
    margenDeseadoPct = 42,
    listaPrecioMultiplicador = 1.0,
    tarifaBaseM2 = 11500,
    tarifaBasePliegoDigital = 950,
    terminaciones = [],
    gutterMm = 3,
  } = params;

  const qty = Math.max(1, Number(cantidad) || 1);
  const w = Math.max(5, Number(anchoMm) || 90);
  const h = Math.max(5, Number(altoMm) || 50);

  const isRoll = sustrato?.tipo_formato === 'BOBINA' || motor === 'GRAN_FORMATO' || motor === 'DTF' || motor === 'SUBLIMACION';

  const nesting = isRoll
    ? calculateRollNesting({
        rollWidthMm: sustrato?.ancho_mm || 1600,
        pieceWidthMm: w,
        pieceHeightMm: h,
        quantity: qty,
        lateralMarginMm: sustrato?.margen_lateral_mm ?? 15,
        gutterMm: Math.max(gutterMm, 5),
      })
    : calculateSheetNesting({
        sheetWidthMm: sustrato?.ancho_mm || 650,
        sheetHeightMm: sustrato?.alto_mm || 950,
        pieceWidthMm: w,
        pieceHeightMm: h,
        pinzaMarginMm: sustrato?.margen_pinza_mm ?? 10,
        lateralMarginMm: sustrato?.margen_lateral_mm ?? 5,
        gutterMm,
      });

  const poses = Math.max(1, nesting.posesPerSheet || 1);
  const pliegosNetos = isRoll
    ? Number((nesting.totalLinearMeters || 1).toFixed(2))
    : Math.ceil(qty / poses);
  const merma = Math.max(0, Number(mermaPct) || 0);
  const pliegosDemasia = isRoll
    ? Number((pliegosNetos * (merma / 100)).toFixed(2))
    : Math.ceil(pliegosNetos * (merma / 100));
  const pliegosTotales = Number((pliegosNetos + pliegosDemasia).toFixed(2));
  const areaM2Total = isRoll
    ? Number((nesting.totalSquareMeters || ((w * h * qty) / 1_000_000)).toFixed(3))
    : Number((((w * h) / 1_000_000) * qty).toFixed(3));

  const fin = calculateFinishingCosts({
    terminaciones,
    cantidad: qty,
    pliegosTotales,
    areaM2Total,
  });

  if (motor === 'OFFSET') {
    const costoPapelUnit = Number(sustrato?.costo_unitario) || 185;
    const costoPapel = pliegosTotales * costoPapelUnit;

    const totalChapas = Math.max(1, Number(coloresFrente) + Number(coloresDorso));
    const costoPlanchaUnit = Number(maquina?.costo_plancha) || 6200;
    const costoPlanchas = totalChapas * costoPlanchaUnit;

    const carasImpresas = Number(coloresDorso) > 0 ? 2 : 1;
    const millaresPasada = Math.max(1, Math.ceil((pliegosTotales * carasImpresas) / 1000));
    const costoPasadaUnit = Number(maquina?.costo_pasada_millar) || 9500;
    const horasMaquina = Math.max(0.4, (pliegosTotales * carasImpresas) / (Number(maquina?.velocidad_pliegos_hora) || 5000));
    const costoMaquina = millaresPasada * costoPasadaUnit + horasMaquina * ((Number(maquina?.costo_hora) || 18000) * 0.35);

    const costoTintas = (pliegosTotales / 1000) * totalChapas * 1450;

    const costoTecnico = Number((costoPapel + costoPlanchas + costoMaquina + costoTintas + fin.costoTerminaciones).toFixed(2));
    const marginFrac = Math.min(0.85, Math.max(0.05, Number(margenDeseadoPct) / 100));
    const ventaImpresion = (costoTecnico - fin.costoTerminaciones) / (1 - marginFrac);
    const subtotalVenta = Number((ventaImpresion + fin.precioTerminaciones).toFixed(2));
    const utilidadItem = Number((subtotalVenta - costoTecnico).toFixed(2));
    const rentabilidadPct = subtotalVenta > 0 ? Number(((utilidadItem / subtotalVenta) * 100).toFixed(2)) : 0;

    return {
      motor,
      nesting,
      posesPorPliego: poses,
      pliegosNetos,
      pliegosDemasia,
      pliegosTotales,
      mermaPct: merma,
      areaM2Total,
      desglose: {
        costoPapel: Number(costoPapel.toFixed(2)),
        costoPlanchas: Number(costoPlanchas.toFixed(2)),
        costoMaquina: Number(costoMaquina.toFixed(2)),
        costoTintas: Number(costoTintas.toFixed(2)),
        costoTerminaciones: fin.costoTerminaciones,
        precioTerminaciones: fin.precioTerminaciones,
      },
      terminacionesDetalle: fin.detalle,
      costoTecnico,
      subtotalVenta,
      precioUnitario: Number((subtotalVenta / qty).toFixed(4)),
      utilidadItem,
      rentabilidadPct,
    };
  }

  // Motor DIGITAL / GRAN_FORMATO / DTF / SUBLIMACION (Lista de Precios + Rentabilidad real)
  let costoInsumo = 0;
  let costoProduccionMaquina = 0;
  let ventaBaseLista = 0;

  if (motor === 'DIGITAL') {
    const caras = Number(coloresDorso) > 0 ? 2 : 1;
    const costoSustrato = pliegosTotales * (Number(sustrato?.costo_unitario) || 145);
    const costoClick = pliegosTotales * caras * 68;
    costoInsumo = costoSustrato + costoClick;
    costoProduccionMaquina = (pliegosTotales / 1000) * (Number(maquina?.costo_hora) || 9200) * 0.45;
    ventaBaseLista = pliegosNetos * caras * (Number(tarifaBasePliegoDigital) || 950) * Number(listaPrecioMultiplicador);
  } else {
    // GRAN_FORMATO, DTF, SUBLIMACION (por m² o metro lineal)
    const unitCost = Number(sustrato?.costo_unitario) || 2900;
    const factorConsumo = motor === 'DTF' ? (nesting.totalLinearMeters || areaM2Total) : Math.max(0.5, areaM2Total);
    costoInsumo = factorConsumo * (1 + merma / 100) * unitCost + factorConsumo * 950; // sustrato + tinta
    costoProduccionMaquina = Math.max(0.25, factorConsumo / 10) * (Number(maquina?.costo_hora) || 7500);
    ventaBaseLista = Math.max(0.5, areaM2Total) * (Number(tarifaBaseM2) || 11500) * Number(listaPrecioMultiplicador);
  }

  const costoTecnico = Number((costoInsumo + costoProduccionMaquina + fin.costoTerminaciones).toFixed(2));
  const subtotalVenta = Number((ventaBaseLista + fin.precioTerminaciones).toFixed(2));
  const utilidadItem = Number((subtotalVenta - costoTecnico).toFixed(2));
  const rentabilidadPct = subtotalVenta > 0 ? Number(((utilidadItem / subtotalVenta) * 100).toFixed(2)) : 0;

  return {
    motor,
    nesting,
    posesPorPliego: poses,
    pliegosNetos,
    pliegosDemasia,
    pliegosTotales,
    mermaPct: merma,
    areaM2Total,
    desglose: {
      costoPapel: Number(costoInsumo.toFixed(2)),
      costoPlanchas: 0,
      costoMaquina: Number(costoProduccionMaquina.toFixed(2)),
      costoTintas: 0,
      costoTerminaciones: fin.costoTerminaciones,
      precioTerminaciones: fin.precioTerminaciones,
    },
    terminacionesDetalle: fin.detalle,
    costoTecnico,
    subtotalVenta,
    precioUnitario: Number((subtotalVenta / qty).toFixed(4)),
    utilidadItem,
    rentabilidadPct,
  };
}

/**
 * Calcula escalas comparativas de cantidad (ej. 500, 1000, 2500)
 */
export function calculateQuantityScales(baseParams, quantities = [500, 1000, 2500]) {
  return quantities.map((q) => {
    const res = calculateHybridQuoteItem({ ...baseParams, cantidad: q });
    return {
      cantidad: q,
      pliegosTotales: res.pliegosTotales,
      costoTecnico: res.costoTecnico,
      subtotalVenta: res.subtotalVenta,
      precioUnitario: res.precioUnitario,
      utilidadItem: res.utilidadItem,
      rentabilidadPct: res.rentabilidadPct,
    };
  });
}
