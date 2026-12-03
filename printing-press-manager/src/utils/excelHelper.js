import * as XLSX from 'xlsx';

/**
 * Exporta el catálogo con precios por lista a un archivo .xlsx descargable.
 */
export function exportCatalogPricesToExcel(productos, listasPrecios, precios) {
  const rows = [];
  for (const prod of productos) {
    const row = {
      SKU: prod.sku,
      Producto: prod.nombre,
      Categoria: prod.categoria_nombre || '',
      Unidad: prod.unidad_venta,
      Costo_Base: Number(prod.costo_base),
      Stock: Number(prod.stock_actual),
    };
    for (const lista of listasPrecios) {
      const found = precios.find((p) => p.producto_id === prod.id && p.lista_precio_id === lista.id);
      row[`Precio_${lista.codigo}`] = found ? Number(found.precio) : 0;
    }
    rows.push(row);
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Lista_Precios');
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Catalogo_Precios_GraficaPress_${stamp}.xlsx`);
}

/**
 * Lee un archivo .xlsx y construye la tabla de vista previa comparando
 * precio anterior vs precio nuevo y variación porcentual antes de aplicar.
 */
export async function parseExcelPricePreview(file, productos, listasPrecios, preciosActuales) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName]);

  const previewRows = [];
  for (const r of rows) {
    const sku = String(r.SKU || r.sku || '').trim();
    if (!sku) continue;
    const prod = productos.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
    if (!prod) continue;

    for (const lista of listasPrecios) {
      const colKey = `Precio_${lista.codigo}`;
      if (r[colKey] === undefined || r[colKey] === '') continue;
      const nuevoPrecio = Number(r[colKey]);
      if (Number.isNaN(nuevoPrecio) || nuevoPrecio < 0) continue;

      const cur = preciosActuales.find((p) => p.producto_id === prod.id && p.lista_precio_id === lista.id);
      const precioAnterior = cur ? Number(cur.precio) : 0;
      const variacionPct = precioAnterior > 0
        ? Number((((nuevoPrecio - precioAnterior) / precioAnterior) * 100).toFixed(2))
        : 100;

      if (nuevoPrecio !== precioAnterior) {
        previewRows.push({
          productoId: prod.id,
          sku: prod.sku,
          nombre: prod.nombre,
          listaPrecioId: lista.id,
          listaCodigo: lista.codigo,
          precioAnterior,
          nuevoPrecio: Number(nuevoPrecio.toFixed(2)),
          variacionPct,
        });
      }
    }
  }
  return previewRows;
}
