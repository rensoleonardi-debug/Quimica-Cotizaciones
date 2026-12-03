import React, { useRef, useState } from 'react';
import { Upload, Download, Percent, Plus } from 'lucide-react';
import CommandBar from '../components/ui/CommandBar';
import InfoBar from '../components/ui/InfoBar';
import FluentModal from '../components/ui/FluentModal';
import { FluentField, fluentFieldClass } from '../components/ui/FluentInput';
import { exportCatalogPricesToExcel, parseExcelPricePreview } from '../utils/excelHelper';
import { erpBridge } from '../services/ipcBridge';
import { formatMoney } from '../utils/pdfGenerator';

export default function CatalogPage({ data, onRefresh }) {
  const fileInputRef = useRef(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [newProdModal, setNewProdModal] = useState(false);
  const [excelPreview, setExcelPreview] = useState(null);
  const [bulkCatId, setBulkCatId] = useState('ALL');
  const [bulkMode, setBulkMode] = useState('PERCENT');
  const [bulkValue, setBulkValue] = useState('10');
  const [notice, setNotice] = useState(null);

  const [newProd, setNewProd] = useState({
    sku: '',
    nombre: '',
    categoriaId: data.categorias[0]?.id || 1,
    unidadVenta: 'Unidad',
    costoBase: 1000,
    stockActual: 50,
    precioMinorista: 2200,
    precioGremio: 1750,
  });

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const rows = await parseExcelPricePreview(file, data.productos, data.listasPrecios, data.precios);
    setExcelPreview(rows);
    e.target.value = '';
  };

  const applyExcelChanges = async () => {
    if (!excelPreview || excelPreview.length === 0) return;
    await erpBridge.applyBulkPrices(excelPreview);
    setExcelPreview(null);
    await onRefresh();
    setNotice({ severity: 'success', title: 'Precios actualizados desde Excel', message: `Se aplicaron ${excelPreview.length} modificaciones de tarifa.` });
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    const val = Number(bulkValue) || 0;
    const targetProds = data.productos.filter((p) => bulkCatId === 'ALL' || String(p.categoria_id) === bulkCatId);
    const updates = [];
    for (const prod of targetProds) {
      for (const lista of data.listasPrecios) {
        const cur = data.precios.find((pr) => pr.producto_id === prod.id && pr.lista_precio_id === lista.id);
        const currentPrice = cur ? Number(cur.precio) : 0;
        const nuevoPrecio = bulkMode === 'PERCENT'
          ? Math.round(currentPrice * (1 + val / 100))
          : Math.max(0, currentPrice + val);
        updates.push({ productoId: prod.id, listaPrecioId: lista.id, nuevoPrecio });
      }
    }
    await erpBridge.applyBulkPrices(updates);
    setBulkModalOpen(false);
    await onRefresh();
    setNotice({ severity: 'success', title: 'Actualización masiva aplicada', message: `Se actualizaron ${updates.length} precios.` });
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    await erpBridge.createProduct({
      sku: newProd.sku,
      nombre: newProd.nombre,
      categoriaId: Number(newProd.categoriaId),
      unidadVenta: newProd.unidadVenta,
      costoBase: Number(newProd.costoBase),
      stockActual: Number(newProd.stockActual),
      precios: [
        { listaPrecioId: 1, precio: Number(newProd.precioMinorista) },
        { listaPrecioId: 2, precio: Number(newProd.precioGremio) },
      ],
    });
    setNewProdModal(false);
    await onRefresh();
    setNotice({ severity: 'success', title: 'Producto creado', message: `"${newProd.nombre}" incorporado al catálogo.` });
  };

  return (
    <div>
      <CommandBar
        title="Catálogo y Listas de Precios"
        subtitle="Gestión de productos, variantes, actualización masiva e importación/exportación Excel (.xlsx)"
        actions={[
          { label: 'Exportar .xlsx', icon: Download, onClick: () => exportCatalogPricesToExcel(data.productos, data.listasPrecios, data.precios) },
          { label: 'Importar .xlsx', icon: Upload, onClick: () => fileInputRef.current?.click() },
          { label: 'Actualización Masiva', icon: Percent, onClick: () => setBulkModalOpen(true) },
          { label: 'Nuevo Producto', icon: Plus, variant: 'primary', onClick: () => setNewProdModal(true) },
        ]}
      />

      <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="hidden" />

      {notice && <InfoBar severity={notice.severity} title={notice.title} message={notice.message} onClose={() => setNotice(null)} />}

      <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card overflow-x-auto">
        <table className="w-full text-xs tabular-nums">
          <thead>
            <tr className="text-left text-[#616161] dark:text-[#A0A0A0] border-b border-black/[0.08] dark:border-white/[0.08]">
              <th className="py-2 font-medium">SKU</th>
              <th className="py-2 font-medium">Producto / Servicio</th>
              <th className="py-2 font-medium">Categoría</th>
              <th className="py-2 font-medium text-right">Stock</th>
              <th className="py-2 font-medium text-right">Costo Base</th>
              {data.listasPrecios.map((l) => (
                <th key={l.id} className="py-2 font-medium text-right">{l.codigo}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
            {data.productos.map((prod) => (
              <tr key={prod.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                <td className="py-2.5 font-mono font-medium">{prod.sku}</td>
                <td className="py-2.5 font-medium">{prod.nombre}</td>
                <td className="py-2.5 text-[#616161] dark:text-[#A0A0A0]">{prod.categoria_nombre}</td>
                <td className="py-2.5 text-right">{prod.stock_actual}</td>
                <td className="py-2.5 text-right">{formatMoney(prod.costo_base)}</td>
                {data.listasPrecios.map((l) => {
                  const pr = data.precios.find((x) => x.producto_id === prod.id && x.lista_precio_id === l.id);
                  return (
                    <td key={l.id} className="py-2.5 text-right font-semibold text-[#0067C0] dark:text-[#60CDFF]">
                      {formatMoney(pr?.precio || 0)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Vista previa de importación Excel */}
      <FluentModal
        open={Boolean(excelPreview)}
        onClose={() => setExcelPreview(null)}
        title="Vista Previa de Importación Excel (.xlsx)"
        subtitle="Verifique los cambios de precio antes de aplicarlos en PostgreSQL"
        widthClass="max-w-3xl"
        footer={
          <>
            <button type="button" onClick={() => setExcelPreview(null)} className="h-8 px-3 rounded text-xs border border-black/15">Cancelar</button>
            <button
              type="button"
              onClick={applyExcelChanges}
              disabled={!excelPreview || excelPreview.length === 0}
              className="h-8 px-4 rounded text-xs font-medium bg-[#0067C0] text-white disabled:opacity-50"
            >
              Aplicar {excelPreview?.length || 0} Cambios
            </button>
          </>
        }
      >
        {excelPreview && excelPreview.length === 0 ? (
          <p className="text-xs text-[#616161]">No se detectaron diferencias de precio en el archivo importado.</p>
        ) : (
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-left border-b border-black/10 text-[#616161]">
                <th className="py-1.5">SKU</th>
                <th className="py-1.5">Producto</th>
                <th className="py-1.5">Lista</th>
                <th className="py-1.5 text-right">Anterior</th>
                <th className="py-1.5 text-right">Nuevo</th>
                <th className="py-1.5 text-right">Variación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {(excelPreview || []).map((row, idx) => (
                <tr key={idx}>
                  <td className="py-1.5 font-mono">{row.sku}</td>
                  <td className="py-1.5">{row.nombre}</td>
                  <td className="py-1.5">{row.listaCodigo}</td>
                  <td className="py-1.5 text-right">{formatMoney(row.precioAnterior)}</td>
                  <td className="py-1.5 text-right font-semibold">{formatMoney(row.nuevoPrecio)}</td>
                  <td className={`py-1.5 text-right font-semibold ${row.variacionPct >= 0 ? 'text-[#0F7B0F]' : 'text-[#C42B1C]'}`}>
                    {row.variacionPct > 0 ? '+' : ''}{row.variacionPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </FluentModal>

      {/* Modal actualización masiva */}
      <FluentModal open={bulkModalOpen} onClose={() => setBulkModalOpen(false)} title="Actualización Masiva de Precios" widthClass="max-w-md">
        <form onSubmit={handleBulkSubmit} className="space-y-3 text-xs">
          <FluentField label="Categoría" htmlFor="bk-cat">
            <select id="bk-cat" value={bulkCatId} onChange={(e) => setBulkCatId(e.target.value)} className={fluentFieldClass}>
              <option value="ALL">Todas las categorías</option>
              {data.categorias.map((c) => <option key={c.id} value={String(c.id)}>{c.nombre}</option>)}
            </select>
          </FluentField>
          <FluentField label="Tipo de Ajuste" htmlFor="bk-mode">
            <select id="bk-mode" value={bulkMode} onChange={(e) => setBulkMode(e.target.value)} className={fluentFieldClass}>
              <option value="PERCENT">Porcentaje (%)</option>
              <option value="FIXED">Monto Fijo ($)</option>
            </select>
          </FluentField>
          <FluentField label="Valor del Ajuste" htmlFor="bk-val">
            <input id="bk-val" type="number" required value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} className={fluentFieldClass} />
          </FluentField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBulkModalOpen(false)} className="h-8 px-3 rounded border border-black/15">Cancelar</button>
            <button type="submit" className="h-8 px-4 rounded bg-[#0067C0] text-white font-medium">Aplicar Ajuste</button>
          </div>
        </form>
      </FluentModal>

      {/* Modal nuevo producto */}
      <FluentModal open={newProdModal} onClose={() => setNewProdModal(false)} title="Nuevo Producto / Servicio" widthClass="max-w-lg">
        <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <FluentField label="SKU" htmlFor="np-sku"><input id="np-sku" required value={newProd.sku} onChange={(e) => setNewProd((p) => ({ ...p, sku: e.target.value }))} className={fluentFieldClass} /></FluentField>
            <FluentField label="Categoría" htmlFor="np-cat">
              <select id="np-cat" value={newProd.categoriaId} onChange={(e) => setNewProd((p) => ({ ...p, categoriaId: e.target.value }))} className={fluentFieldClass}>
                {data.categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </FluentField>
          </div>
          <FluentField label="Nombre" htmlFor="np-nom"><input id="np-nom" required value={newProd.nombre} onChange={(e) => setNewProd((p) => ({ ...p, nombre: e.target.value }))} className={fluentFieldClass} /></FluentField>
          <div className="grid grid-cols-2 gap-3">
            <FluentField label="Costo Base" htmlFor="np-cos"><input id="np-cos" type="number" value={newProd.costoBase} onChange={(e) => setNewProd((p) => ({ ...p, costoBase: e.target.value }))} className={fluentFieldClass} /></FluentField>
            <FluentField label="Stock Inicial" htmlFor="np-stk"><input id="np-stk" type="number" value={newProd.stockActual} onChange={(e) => setNewProd((p) => ({ ...p, stockActual: e.target.value }))} className={fluentFieldClass} /></FluentField>
            <FluentField label="Precio Minorista" htmlFor="np-min"><input id="np-min" type="number" value={newProd.precioMinorista} onChange={(e) => setNewProd((p) => ({ ...p, precioMinorista: e.target.value }))} className={fluentFieldClass} /></FluentField>
            <FluentField label="Precio Gremio" htmlFor="np-gre"><input id="np-gre" type="number" value={newProd.precioGremio} onChange={(e) => setNewProd((p) => ({ ...p, precioGremio: e.target.value }))} className={fluentFieldClass} /></FluentField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewProdModal(false)} className="h-8 px-3 rounded border border-black/15">Cancelar</button>
            <button type="submit" className="h-8 px-4 rounded bg-[#0067C0] text-white font-medium">Guardar Producto</button>
          </div>
        </form>
      </FluentModal>
    </div>
  );
}
